import { describe, expect, it } from "vitest";

import {
  buildSearchQuery,
  buildSearchTerms,
  fetchComplementaryWithSearch,
  ISKRA_SEARCH_LIMIT,
  searchProducts,
  type IskraSearchProduct,
  type SearchClient,
  type SearchResult,
} from "../../app/lib/iskra-search";
import type { RecommendationsResult } from "../../app/lib/iskra-recommendations";
import { fixtureProductId, getIskraFixture, type IskraFixtureKey } from "./catalog.fixture";

/** Fixture product in the shape Shopify returns: ProductCard fields plus the product GID. */
function withId(key: IskraFixtureKey) {
  return { ...getIskraFixture(key).product, id: fixtureProductId(key) };
}

const SOURCE_A = { id: fixtureProductId("A"), title: getIskraFixture("A").product.title };

describe("search terms", () => {
  it("keeps significant words, lowercased, without stopwords or duplicates", () => {
    expect(buildSearchTerms("Art Deco brass lamp")).toEqual(["art", "deco", "brass", "lamp"]);
    expect(buildSearchTerms("The Lamp of the Lamp!")).toEqual(["lamp"]);
  });

  it("caps the number of terms and builds an OR query", () => {
    expect(buildSearchTerms("one two three four five six", 3)).toEqual(["one", "two", "three"]);
    expect(buildSearchQuery(["art", "deco"])).toBe("art OR deco");
    expect(buildSearchQuery([])).toBeNull();
  });
});

describe("searchProducts", () => {
  it("passes the query and limit, and drops null nodes", async () => {
    const seen: Record<string, unknown>[] = [];
    const client: SearchClient = {
      graphql: async (_query, options) => {
        seen.push(options.variables);
        return { data: { products: { nodes: [withId("C") as IskraSearchProduct, null] } } };
      },
    };

    const result = await searchProducts(client, "art OR deco", 500);

    expect(seen[0]).toEqual({ query: "art OR deco", first: ISKRA_SEARCH_LIMIT });
    expect(result).toEqual({ ok: true, products: [withId("C")] });
  });

  it("treats a null query as Explore, and a missing data object as an error", async () => {
    const explore: SearchClient = {
      graphql: async (_query, options) => {
        expect(options.variables.query).toBeNull();
        return { data: { products: { nodes: [] } } };
      },
    };
    expect(await searchProducts(explore, null)).toEqual({ ok: true, products: [] });

    const broken: SearchClient = { graphql: async () => ({ errors: [{ message: "x" }] }) };
    expect(await searchProducts(broken, null)).toEqual({ ok: false, reason: "error" });
  });
});

describe("fetchComplementaryWithSearch", () => {
  it("finds C for A when COMPLEMENTARY returns nothing", async () => {
    const queries: (string | null)[] = [];
    const result = await fetchComplementaryWithSearch(
      {
        recommend: async (): Promise<RecommendationsResult> => ({ ok: true, products: [] }),
        search: async (query): Promise<SearchResult> => {
          queries.push(query);
          // Catalog-wide search for "art OR deco OR brass OR lamp" would match A–D and more.
          return { ok: true, products: [withId("A"), withId("B"), withId("C"), withId("D")] };
        },
      },
      SOURCE_A,
    );

    expect(queries).toEqual(["art OR deco OR brass OR lamp"]);
    expect(result).toEqual({
      ok: true,
      products: [withId("B"), withId("C"), withId("D")],
      usedSearch: true,
    });
    if (!result.ok) throw new Error("expected ok");
    expect(result.products.map((p) => p.id)).toContain(fixtureProductId("C"));
    expect(result.products.map((p) => p.id)).not.toContain(SOURCE_A.id);
  });

  it("uses COMPLEMENTARY results without searching when they exist", async () => {
    let searched = false;
    const result = await fetchComplementaryWithSearch(
      {
        recommend: async (): Promise<RecommendationsResult> => ({
          ok: true,
          products: [withId("A"), withId("C")],
        }),
        search: async (): Promise<SearchResult> => {
          searched = true;
          return { ok: true, products: [] };
        },
      },
      SOURCE_A,
    );

    expect(searched).toBe(false);
    expect(result).toEqual({ ok: true, products: [withId("C")], usedSearch: false });
  });

  it("still searches when COMPLEMENTARY fails", async () => {
    const result = await fetchComplementaryWithSearch(
      {
        recommend: async (): Promise<RecommendationsResult> => ({ ok: false, reason: "error" }),
        search: async (): Promise<SearchResult> => ({ ok: true, products: [withId("C")] }),
      },
      SOURCE_A,
    );

    expect(result).toEqual({ ok: true, products: [withId("C")], usedSearch: true });
  });

  it("reports an error when the search fails", async () => {
    const result = await fetchComplementaryWithSearch(
      {
        recommend: async (): Promise<RecommendationsResult> => ({ ok: true, products: [] }),
        search: async (): Promise<SearchResult> => ({ ok: false, reason: "error" }),
      },
      SOURCE_A,
    );

    expect(result).toEqual({ ok: false, reason: "error" });
  });

  it("does not search for a title with no usable words", async () => {
    let searched = false;
    const result = await fetchComplementaryWithSearch(
      {
        recommend: async (): Promise<RecommendationsResult> => ({ ok: true, products: [] }),
        search: async (): Promise<SearchResult> => {
          searched = true;
          return { ok: true, products: [withId("C")] };
        },
      },
      { id: SOURCE_A.id, title: "the of" },
    );

    expect(searched).toBe(false);
    expect(result).toEqual({ ok: true, products: [], usedSearch: false });
  });
});
