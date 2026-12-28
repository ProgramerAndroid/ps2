// Refreshes variants and prices from Shopify right before ISKRA responds (step 13).
// Candidates come from recommendations or search, which can be stale. Shopify's current
// variants decide availability, and the current variant prices decide the budget check.
// Pure functions apart from fetchFreshSnapshots, which only reads the Storefront API.

import { gql } from "@shopify/hydrogen";

import { checkAvailability } from "./iskra-availability";
import { fitsBudget, sumMinorUnits, toMinorUnits, type MoneyInput } from "./iskra-budget";

export const ISKRA_FRESH_QUERY = gql(`
  query IskraFreshProducts(
    $ids: [ID!]!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    nodes(ids: $ids) {
      ... on Product {
        id
        variants(first: 100) {
          nodes {
            id
            availableForSale
            price {
              amount
              currencyCode
            }
          }
        }
      }
    }
  }
`);

/** One variant as Shopify reports it now. */
export type FreshVariant = {
  id: string;
  availableForSale: boolean;
  price: MoneyInput;
};

/** Current state of one product. Absent from the response when Shopify does not return it. */
export type FreshSnapshot = {
  id: string;
  variants: FreshVariant[];
};

export type FreshSnapshotsResult = { ok: true; snapshots: FreshSnapshot[] } | { ok: false; reason: "error" };

/** Minimal client shape, so tests can pass a fake without a network. */
export type FreshClient = {
  graphql: (
    query: string,
    options: { variables: Record<string, unknown> },
  ) => Promise<{
    data?: {
      nodes?: (
        | { id: string; variants?: { nodes?: (FreshVariant | null)[] | null } | null }
        | null
      )[] | null;
    } | null;
    errors?: unknown;
  }>;
};

/**
 * Reads current variants and prices for the given product IDs. A null entry (unpublished or
 * unknown product) is left out, so the refresh treats it as unavailable. A failed call gives an
 * error, never stale data.
 */
export async function fetchFreshSnapshots(client: FreshClient, productIds: string[]): Promise<FreshSnapshotsResult> {
  if (productIds.length === 0) return { ok: true, snapshots: [] };

  let response: Awaited<ReturnType<FreshClient["graphql"]>>;
  try {
    response = await client.graphql(ISKRA_FRESH_QUERY as unknown as string, {
      variables: { ids: productIds },
    });
  } catch {
    return { ok: false, reason: "error" };
  }

  if (!response.data) {
    return { ok: false, reason: "error" };
  }

  const snapshots: FreshSnapshot[] = [];
  for (const node of response.data.nodes ?? []) {
    if (!node) continue;
    snapshots.push({ id: node.id, variants: (node.variants?.nodes ?? []).filter((v): v is FreshVariant => Boolean(v)) });
  }
  return { ok: true, snapshots };
}

export type RefreshBudget = { maxTotalMinor: number; currency: string };

export type ExcludedCandidate = {
  id: string;
  reason: "unpublished" | "no-available-variant" | "invalid-price";
};

export type RefreshedProduct<T> = T & {
  /** Cheapest available variant price, from Shopify now. */
  price: MoneyInput;
  priceMinor: number;
};

export type RefreshResult<T> = {
  products: RefreshedProduct<T>[];
  excluded: ExcludedCandidate[];
  /** Sum of the kept products, in minor units. Null when there is nothing to sum or the sum is not valid. */
  totalMinor: number | null;
  /** Null when no budget was given, or the sum could not be made (mixed currencies). */
  withinBudget: boolean | null;
};

/**
 * Applies current Shopify state to candidates. A candidate is dropped when Shopify has no snapshot
 * for it, when no variant is available, or when a price cannot be read. Each kept product gets its
 * cheapest available variant price. With a budget, the kept products are summed and checked, so a
 * price rise can push the total over the limit.
 */
export function refreshCandidates<T extends { id: string }>(
  candidates: readonly T[],
  snapshots: readonly FreshSnapshot[],
  budget?: RefreshBudget,
): RefreshResult<T> {
  const byId = new Map(snapshots.map((snapshot) => [snapshot.id, snapshot]));
  const products: RefreshedProduct<T>[] = [];
  const excluded: ExcludedCandidate[] = [];

  for (const candidate of candidates) {
    const snapshot = byId.get(candidate.id);
    if (!snapshot) {
      excluded.push({ id: candidate.id, reason: "unpublished" });
      continue;
    }

    const availability = checkAvailability({ published: true, variants: snapshot.variants });
    // A snapshot exists, so the product is published; the only other exclusion is no available variant.
    if (!availability.recommendable) {
      excluded.push({ id: candidate.id, reason: "no-available-variant" });
      continue;
    }

    // Cheapest available variant, compared in minor units. checkAvailability returns IDs only,
    // so the price comes from the snapshot's variant with the same ID.
    const priceById = new Map(snapshot.variants.map((variant) => [variant.id, variant.price]));
    let cheapest: { price: MoneyInput; minor: number } | null = null;
    let priceError = false;
    for (const available of availability.availableVariants) {
      const price = priceById.get(available.id);
      const minor = price ? toMinorUnits(price) : null;
      if (!price || !minor?.ok) {
        priceError = true;
        break;
      }
      if (cheapest === null || minor.minor < cheapest.minor) {
        cheapest = { price, minor: minor.minor };
      }
    }
    if (priceError || cheapest === null) {
      excluded.push({ id: candidate.id, reason: "invalid-price" });
      continue;
    }

    products.push({ ...candidate, price: cheapest.price, priceMinor: cheapest.minor });
  }

  if (products.length === 0) {
    return { products, excluded, totalMinor: null, withinBudget: budget ? true : null };
  }

  const sum = sumMinorUnits(products.map((product) => product.price));
  if (!sum.ok) {
    return { products, excluded, totalMinor: null, withinBudget: null };
  }

  if (!budget) {
    return { products, excluded, totalMinor: sum.minor, withinBudget: null };
  }
  if (sum.currencyCode !== budget.currency) {
    return { products, excluded, totalMinor: sum.minor, withinBudget: null };
  }
  return { products, excluded, totalMinor: sum.minor, withinBudget: fitsBudget(sum.minor, budget.maxTotalMinor) };
}
