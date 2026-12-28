import { describe, expect, it } from "vitest";

import {
  fetchFreshSnapshots,
  refreshCandidates,
  type FreshClient,
  type FreshSnapshot,
} from "../../app/lib/iskra-refresh";
import { fixtureProductId, getIskraFixture, type IskraFixtureKey } from "./catalog.fixture";
import { blockNetwork } from "./offline";

blockNetwork();

const BUDGET = { maxTotalMinor: 80000, currency: "PLN" }; // PLN 800

/** Shopify state for one fixture product: every variant at the given PLN amount. */
function snapshotOf(
  key: IskraFixtureKey,
  options: { amount?: string; availableForSale?: boolean; variantAvailability?: Record<string, boolean> } = {},
): FreshSnapshot {
  const fixture = getIskraFixture(key);
  const amount = options.amount ?? fixture.product.priceRange.minVariantPrice.amount;
  return {
    id: fixtureProductId(key),
    variants: fixture.variants.map((variant) => ({
      id: variant.id,
      availableForSale: options.variantAvailability?.[variant.id] ?? options.availableForSale ?? variant.availableForSale,
      price: { amount, currencyCode: "PLN" },
    })),
  };
}

/** Candidates as the earlier steps produced them: their IDs only; prices here are stale on purpose. */
const candidates = (...keys: IskraFixtureKey[]) => keys.map((key) => ({ id: fixtureProductId(key) }));

describe("refresh variants and prices before responding", () => {
  it("drops D once it has sold, even though the candidate was fetched while it was available", () => {
    const stale = candidates("C", "D");
    const before = refreshCandidates(stale, [snapshotOf("C"), snapshotOf("D")]);
    expect(before.products.map((p) => p.id)).toEqual([fixtureProductId("C"), fixtureProductId("D")]);

    // D sells out. The candidate list is unchanged, so only the fresh snapshot can remove it.
    const after = refreshCandidates(stale, [snapshotOf("C"), snapshotOf("D", { availableForSale: false })]);
    expect(after.products.map((p) => p.id)).toEqual([fixtureProductId("C")]);
    expect(after.excluded).toEqual([{ id: fixtureProductId("D"), reason: "no-available-variant" }]);
  });

  it("a price increase for C pushes C + D over the budget", () => {
    // C + D = PLN 770 at the test prices: within PLN 800.
    const unchanged = refreshCandidates(candidates("C", "D"), [snapshotOf("C"), snapshotOf("D")], BUDGET);
    expect(unchanged.totalMinor).toBe(77000);
    expect(unchanged.withinBudget).toBe(true);

    // C rises to PLN 700: C + D = PLN 820, over the limit. The budget check must see the new price.
    const raised = refreshCandidates(
      candidates("C", "D"),
      [snapshotOf("C", { amount: "700.00" }), snapshotOf("D")],
      BUDGET,
    );
    const c = raised.products.find((p) => p.id === fixtureProductId("C"));
    expect(c?.priceMinor).toBe(70000);
    expect(raised.totalMinor).toBe(82000);
    expect(raised.withinBudget).toBe(false);
  });

  it("uses the cheapest available variant, ignoring unavailable sizes", () => {
    // F: size S is cheaper but unavailable, so M (PLN 180) is the price.
    const result = refreshCandidates(candidates("F"), [
      snapshotOf("F", { variantAvailability: { "gid://shopify/ProductVariant/2006": false } }),
    ]);
    expect(result.products[0]?.priceMinor).toBe(18000);
  });

  it("excludes a candidate that Shopify does not return (unpublished)", () => {
    // G is unpublished, so Shopify returns no snapshot for it.
    const result = refreshCandidates(candidates("C", "G"), [snapshotOf("C")]);
    expect(result.products.map((p) => p.id)).toEqual([fixtureProductId("C")]);
    expect(result.excluded).toEqual([{ id: fixtureProductId("G"), reason: "unpublished" }]);
  });

  it("gives no budget verdict for mixed currencies", () => {
    const result = refreshCandidates(
      candidates("C", "D"),
      [snapshotOf("C"), { ...snapshotOf("D"), variants: snapshotOf("D").variants.map((v) => ({ ...v, price: { amount: "120.00", currencyCode: "EUR" } })) }],
      BUDGET,
    );
    expect(result.withinBudget).toBeNull();
    expect(result.totalMinor).toBeNull();
  });

  it("returns no budget verdict when no budget was requested", () => {
    const result = refreshCandidates(candidates("C"), [snapshotOf("C")]);
    expect(result.withinBudget).toBeNull();
    expect(result.totalMinor).toBe(65000);
  });
});

describe("fetchFreshSnapshots", () => {
  it("keeps returned products and leaves out null entries", async () => {
    const client: FreshClient = {
      graphql: async () => ({
        data: {
          nodes: [
            {
              id: fixtureProductId("C"),
              variants: {
                nodes: [{ id: "gid://shopify/ProductVariant/2003", availableForSale: true, price: { amount: "650.00", currencyCode: "PLN" } }],
              },
            },
            null,
          ],
        },
      }),
    };
    const result = await fetchFreshSnapshots(client, [fixtureProductId("C"), fixtureProductId("G")]);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.snapshots.map((s) => s.id)).toEqual([fixtureProductId("C")]);
  });

  it("makes no call for an empty list", async () => {
    let calls = 0;
    const client: FreshClient = {
      graphql: async () => {
        calls += 1;
        return { data: { nodes: [] } };
      },
    };
    expect(await fetchFreshSnapshots(client, [])).toEqual({ ok: true, snapshots: [] });
    expect(calls).toBe(0);
  });

  it("returns an error, not stale data, when the call fails", async () => {
    const thrown: FreshClient = {
      graphql: async () => {
        throw new Error("network down");
      },
    };
    expect(await fetchFreshSnapshots(thrown, [fixtureProductId("C")])).toEqual({ ok: false, reason: "error" });

    const noData: FreshClient = { graphql: async () => ({ errors: [{ message: "x" }] }) };
    expect(await fetchFreshSnapshots(noData, [fixtureProductId("C")])).toEqual({ ok: false, reason: "error" });
  });
});
