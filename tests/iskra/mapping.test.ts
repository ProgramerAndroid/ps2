import { describe, expect, it } from "vitest";
import { mergeCandidates, toCandidates, type IskraSourceProduct } from "../../app/lib/iskra-mapping";
import { fixtureProductId, getIskraFixture } from "./catalog.fixture";
import { blockNetwork } from "./offline";

blockNetwork();

/** A fixture product with its Shopify ID, shaped like a recommendation result. */
function withId(key: Parameters<typeof getIskraFixture>[0]): IskraSourceProduct {
  return { ...getIskraFixture(key).product, id: fixtureProductId(key) };
}

describe("ISKRA result mapping (step 11)", () => {
  it("maps a result to the shared candidate type with its source", () => {
    const [candidate] = toCandidates([withId("C")], "complementary");
    expect(candidate.id).toBe(fixtureProductId("C"));
    expect(candidate.title).toBe(getIskraFixture("C").product.title);
    expect(candidate.sources).toEqual(["complementary"]);
  });

  it("a missing image causes no error and keeps the product", () => {
    const noImage = {
      ...withId("D"),
      featuredImage: null,
      images: { nodes: [] },
    };
    const [candidate] = toCandidates([noImage], "related");
    expect(candidate.featuredImage).toBeNull();
    expect(candidate.images.nodes).toEqual([]);
    expect(candidate.id).toBe(fixtureProductId("D"));
  });

  it("null and undefined lists map to no candidates", () => {
    expect(toCandidates(null, "related")).toEqual([]);
    expect(toCandidates(undefined, "search")).toEqual([]);
    expect(toCandidates([], "search")).toEqual([]);
  });

  it("drops null entries inside a list", () => {
    const result = toCandidates([null, withId("E"), undefined], "related");
    expect(result.map((c) => c.id)).toEqual([fixtureProductId("E")]);
  });

  it("a duplicate across sources retains both sources", () => {
    const related = toCandidates([withId("C"), withId("D")], "related");
    const complementary = toCandidates([withId("C")], "complementary");
    const merged = mergeCandidates(related, complementary);

    expect(merged.map((c) => c.id)).toEqual([fixtureProductId("C"), fixtureProductId("D")]);
    expect(merged[0].sources).toEqual(["related", "complementary"]);
    expect(merged[1].sources).toEqual(["related"]);
  });

  it("the same source listed twice is not repeated", () => {
    const twice = toCandidates([withId("C"), withId("C")], "search");
    const merged = mergeCandidates(twice);
    expect(merged).toHaveLength(1);
    expect(merged[0].sources).toEqual(["search"]);
  });
});
