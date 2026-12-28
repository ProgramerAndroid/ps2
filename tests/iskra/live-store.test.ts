// Live check against a Shopify Storefront API (step 14). Skipped unless ISKRA_LIVE_TEST=1, so the
// normal local run makes no network calls. The store defaults to the public mock.shop test store
// (no token needed). Set ISKRA_LIVE_STORE to another store host; its public token, if any, is read
// from PUBLIC_STOREFRONT_TOKEN and is never printed. Sends the same query strings the app uses.

import { describe, expect, it } from "vitest";

import { ISKRA_RECOMMENDATIONS_QUERY, fetchProductRecommendations, type RecommendationsClient } from "../../app/lib/iskra-recommendations";
import { fetchComplementaryWithSearch, ISKRA_SEARCH_QUERY, searchProducts, type SearchClient } from "../../app/lib/iskra-search";
import { fetchFreshSnapshots, refreshCandidates, type FreshClient } from "../../app/lib/iskra-refresh";

const LIVE = process.env.ISKRA_LIVE_TEST === "1";
const STORE = process.env.ISKRA_LIVE_STORE ?? "mock.shop";
const API_VERSION = process.env.ISKRA_LIVE_API_VERSION ?? "2026-01";
const TOKEN = process.env.PUBLIC_STOREFRONT_TOKEN;
const ENDPOINT = `https://${STORE}/api/${API_VERSION}/graphql.json`;

/** Plain fetch against the Storefront API. Returns the parsed JSON body, or throws on transport errors. */
async function storefront(query: string, variables: Record<string, unknown>): Promise<{ data?: any; errors?: unknown }> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (TOKEN) headers["X-Shopify-Storefront-Access-Token"] = TOKEN;
  const response = await fetch(ENDPOINT, { method: "POST", headers, body: JSON.stringify({ query, variables }) });
  if (!response.ok) throw new Error(`Storefront HTTP ${response.status}`);
  return (await response.json()) as { data?: any; errors?: unknown };
}

const client = {
  graphql: (query: string, options: { variables: Record<string, unknown> }) =>
    storefront(query, options.variables),
} as unknown as RecommendationsClient & SearchClient & FreshClient;

describe.skipIf(!LIVE)(`live Storefront check on ${STORE} (step 14)`, () => {
  it("an available product returns recommendations in both modes, or a clean empty list", async () => {
    const list = await storefront(
      "query { products(first: 10) { nodes { id handle availableForSale } } }",
      {},
    );
    const products: { id: string; availableForSale: boolean }[] = list.data.products.nodes;
    const available = products.find((p) => p.availableForSale);
    expect(available, "store has an available product").toBeDefined();

    const complementary = await fetchProductRecommendations(client, available!.id, "complementary");
    const similar = await fetchProductRecommendations(client, available!.id, "similar");
    expect(complementary.ok).toBe(true);
    expect(similar.ok).toBe(true);
    console.info(
      `[live] ${STORE} available ${available!.id}: complementary=${complementary.ok ? complementary.products.length : "error"}, similar=${similar.ok ? similar.products.length : "error"}`,
    );
  });

  it("a product with no COMPLEMENTARY recommendations falls back to search and drops itself", async () => {
    const list = await storefront("query { products(first: 50) { nodes { id title } } }", {});
    const products: { id: string; title: string }[] = list.data.products.nodes;

    let empty: { id: string; title: string } | undefined;
    for (const product of products) {
      const rec = await fetchProductRecommendations(client, product.id, "complementary");
      if (rec.ok && rec.products.length === 0) {
        empty = product;
        break;
      }
    }
    // Fails, not passes, when the store has no such product: the fallback is then untested.
    expect(empty, `store ${STORE} has a product with no COMPLEMENTARY recommendations among ${products.length} checked`).toBeDefined();
    if (!empty) return;

    const result = await fetchComplementaryWithSearch(
      {
        recommend: () => fetchProductRecommendations(client, empty!.id, "complementary"),
        search: (query) => searchProducts(client, query),
      },
      empty!,
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.products.map((p) => p.id)).not.toContain(empty!.id);
      console.info(`[live] ${STORE} no-recommendation product ${empty!.id}: fallback returned ${result.products.length}, usedSearch=${result.usedSearch}`);
    }
  }, 60_000);

  it("an ID Shopify does not return is excluded as unpublished", async () => {
    // A product that is not visible in this store's channel comes back as null, like an unpublished product.
    const missingId = "gid://shopify/Product/1";
    const fresh = await fetchFreshSnapshots(client, [missingId]);
    expect(fresh.ok).toBe(true);
    if (!fresh.ok) return;
    const result = refreshCandidates([{ id: missingId }], fresh.snapshots);
    expect(result.products).toEqual([]);
    expect(result.excluded).toEqual([{ id: missingId, reason: "unpublished" }]);
  });

  it("the ISKRA queries are accepted by the live schema", async () => {
    // Confirms the field names and variables used by the app modules.
    const rec = await storefront(ISKRA_RECOMMENDATIONS_QUERY as unknown as string, {
      productId: (await storefront("query { products(first: 1) { nodes { id } } }", {})).data.products.nodes[0].id,
      intent: "COMPLEMENTARY",
    });
    expect(rec.errors).toBeUndefined();

    const search = await storefront(ISKRA_SEARCH_QUERY as unknown as string, { query: "shirt", first: 3 });
    expect(search.errors).toBeUndefined();
  });
});
