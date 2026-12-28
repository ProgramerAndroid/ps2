import { describe, expect, it, vi } from "vitest";
import {
  fetchProductRecommendations,
  ISKRA_RECOMMENDATIONS_QUERY,
  type RecommendationsClient,
} from "../../app/lib/iskra-recommendations";
import { fixtureProductId, getIskraFixture } from "./catalog.fixture";
import { blockNetwork } from "./offline";

blockNetwork();

/** Builds a fake client that resolves with the given body. No network is used. */
function fakeClient(body: unknown) {
  const graphql = vi.fn(async () => body as Awaited<ReturnType<RecommendationsClient["graphql"]>>);
  return { client: { graphql } as RecommendationsClient, graphql };
}

describe("ISKRA productRecommendations (step 10)", () => {
  it("sends RELATED for similar and COMPLEMENTARY for complementary", async () => {
    const id = fixtureProductId("A");
    const similar = fakeClient({ data: { productRecommendations: [] } });
    await fetchProductRecommendations(similar.client, id, "similar");
    expect(similar.graphql).toHaveBeenCalledWith(expect.any(String), {
      variables: { productId: id, intent: "RELATED" },
    });

    const complementary = fakeClient({ data: { productRecommendations: [] } });
    await fetchProductRecommendations(complementary.client, id, "complementary");
    expect(complementary.graphql).toHaveBeenCalledWith(expect.any(String), {
      variables: { productId: id, intent: "COMPLEMENTARY" },
    });
  });

  it("handles a null list as ok with no products", async () => {
    const { client } = fakeClient({ data: { productRecommendations: null } });
    expect(await fetchProductRecommendations(client, fixtureProductId("A"), "complementary")).toEqual({
      ok: true,
      products: [],
    });
  });

  it("handles an empty list as ok with no products", async () => {
    const { client } = fakeClient({ data: { productRecommendations: [] } });
    expect(await fetchProductRecommendations(client, fixtureProductId("A"), "similar")).toEqual({
      ok: true,
      products: [],
    });
  });

  it("drops null entries inside the list", async () => {
    const c = getIskraFixture("C");
    const { client } = fakeClient({
      data: { productRecommendations: [null, { ...c.product, id: fixtureProductId("C") }, null] },
    });
    const result = await fetchProductRecommendations(client, fixtureProductId("A"), "complementary");
    expect(result.ok && result.products.map((p) => p.id)).toEqual([fixtureProductId("C")]);
  });

  it("returns an error result with no data, without throwing", async () => {
    const { client } = fakeClient({ data: null, errors: [{ message: "upstream detail" }] });
    expect(await fetchProductRecommendations(client, fixtureProductId("A"), "complementary")).toEqual({
      ok: false,
      reason: "error",
    });
  });

  it("returns an error result when the client throws", async () => {
    const client = {
      graphql: vi.fn(async () => {
        throw new Error("boom");
      }),
    } as unknown as RecommendationsClient;
    expect(await fetchProductRecommendations(client, fixtureProductId("A"), "similar")).toEqual({
      ok: false,
      reason: "error",
    });
  });

  it("uses an @inContext query so market and language apply", () => {
    expect(ISKRA_RECOMMENDATIONS_QUERY).toContain("@inContext");
    expect(ISKRA_RECOMMENDATIONS_QUERY).toContain("productRecommendations");
  });
});
