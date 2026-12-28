// Shopify product search for ISKRA (step 12). Used for Explore (no source product) and as the
// fallback when COMPLEMENTARY recommendations are empty or fail. Like the recommendations query,
// it carries @inContext so the store's market and language apply. Field list mirrors ProductCard.

import { gql, type StorefrontApi } from "@shopify/hydrogen";

import type { IskraRecommendationProduct, RecommendationsResult } from "./iskra-recommendations";

/** Upper bound for candidates per search, matching the 20-candidate limit used later for ranking. */
export const ISKRA_SEARCH_LIMIT = 20;

export const ISKRA_SEARCH_QUERY = gql(`
  query IskraProductSearch(
    $query: String
    $first: Int!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    products(first: $first, query: $query) {
      nodes {
        id
        handle
        title
        featuredImage {
          url
          altText
          width
          height
        }
        images(first: 2) {
          nodes {
            url
            altText
          }
        }
        availableForSale
        priceRange {
          minVariantPrice {
            amount
            currencyCode
          }
        }
        compareAtPriceRange {
          minVariantPrice {
            amount
            currencyCode
          }
        }
      }
    }
  }
`);

export type IskraSearchProduct = NonNullable<
  StorefrontApi.ResultOf<typeof ISKRA_SEARCH_QUERY>["products"]["nodes"]
>[number];

export type SearchResult = { ok: true; products: IskraSearchProduct[] } | { ok: false; reason: "error" };

/** Minimal client shape, so tests can pass a fake without a network. */
export type SearchClient = {
  graphql: (
    query: string,
    options: { variables: Record<string, unknown> },
  ) => Promise<{
    data?: { products?: { nodes?: (IskraSearchProduct | null)[] | null } | null } | null;
    errors?: unknown;
  }>;
};

const STOPWORDS = new Set(["a", "an", "and", "for", "in", "of", "on", "or", "the", "to", "with"]);

/** Significant words from a product title, lowercased, without punctuation, duplicates or stopwords. */
export function buildSearchTerms(title: string, maxTerms = 4): string[] {
  const words = title
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 0 && !STOPWORDS.has(word));
  return [...new Set(words)].slice(0, maxTerms);
}

/** Shopify search syntax: any of the terms matches. Null when there are no terms. */
export function buildSearchQuery(terms: string[]): string | null {
  return terms.length > 0 ? terms.join(" OR ") : null;
}

function clampLimit(limit: number): number {
  return Math.min(Math.max(1, Math.floor(limit)), ISKRA_SEARCH_LIMIT);
}

/**
 * Searches products. A null query returns the catalog in Shopify's default order (Explore).
 * Null nodes are dropped. Nothing is thrown; upstream details are not returned.
 */
export async function searchProducts(
  client: SearchClient,
  query: string | null,
  limit: number = ISKRA_SEARCH_LIMIT,
): Promise<SearchResult> {
  let response: Awaited<ReturnType<SearchClient["graphql"]>>;
  try {
    response = await client.graphql(ISKRA_SEARCH_QUERY as unknown as string, {
      variables: { query, first: clampLimit(limit) },
    });
  } catch {
    return { ok: false, reason: "error" };
  }

  if (!response.data) {
    return { ok: false, reason: "error" };
  }

  const nodes = response.data.products?.nodes ?? [];
  return { ok: true, products: nodes.filter((node): node is IskraSearchProduct => Boolean(node)) };
}

export type ComplementaryDeps = {
  /** Shopify COMPLEMENTARY recommendations for the source product. */
  recommend: () => Promise<RecommendationsResult>;
  /** Shopify search, given the query built from the source title. */
  search: (query: string | null) => Promise<SearchResult>;
};

export type ComplementaryProduct = IskraRecommendationProduct | IskraSearchProduct;

export type ComplementaryResult =
  | { ok: true; products: ComplementaryProduct[]; usedSearch: boolean }
  | { ok: false; reason: "error" };

/**
 * Complementary items for a source product. COMPLEMENTARY recommendations are used when they return
 * anything. Otherwise search uses terms from the source title. The source product is always removed.
 * A failed search gives error, so the caller can report the fallback status.
 */
export async function fetchComplementaryWithSearch(
  deps: ComplementaryDeps,
  source: { id: string; title: string },
  limit: number = ISKRA_SEARCH_LIMIT,
): Promise<ComplementaryResult> {
  const cap = clampLimit(limit);
  const recommendations = await deps.recommend();
  if (recommendations.ok) {
    const fromShopify = recommendations.products.filter((product) => product.id !== source.id);
    if (fromShopify.length > 0) {
      return { ok: true, products: fromShopify.slice(0, cap), usedSearch: false };
    }
  }

  // A title with no usable words gives no query. A null query would list the whole catalog,
  // which is not a complementary result, so return nothing in that case.
  const query = buildSearchQuery(buildSearchTerms(source.title));
  if (query === null) {
    return { ok: true, products: [], usedSearch: false };
  }

  const searched = await deps.search(query);
  if (!searched.ok) {
    return { ok: false, reason: "error" };
  }

  const products = searched.products.filter((product) => product.id !== source.id);
  return { ok: true, products: products.slice(0, cap), usedSearch: true };
}
