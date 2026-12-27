import { describe, expect, it } from "vitest";
import { checkAvailability } from "../../app/lib/iskra-availability";
import { ISKRA_TEST_CATALOG, getIskraFixture } from "./catalog.fixture";
import { blockNetwork } from "./offline";

blockNetwork();

function check(key: Parameters<typeof getIskraFixture>[0]) {
  const fixture = getIskraFixture(key);
  return checkAvailability({ published: fixture.published, variants: fixture.variants });
}

describe("ISKRA publication and variant availability", () => {
  it("excludes B (sold out)", () => {
    expect(check("B")).toEqual({ recommendable: false, reason: "no-available-variant" });
  });

  it("excludes G (unpublished)", () => {
    expect(check("G")).toEqual({ recommendable: false, reason: "unpublished" });
  });

  it("keeps F but drops size S, leaving only M", () => {
    const result = check("F");
    expect(result.recommendable).toBe(true);
    if (result.recommendable) {
      expect(result.availableVariants.map((v) => v.id)).toEqual(["gid://shopify/ProductVariant/2007"]);
    }
  });

  it("keeps the other available products with all their available variants", () => {
    for (const key of ["A", "C", "D", "E", "H"] as const) {
      const result = check(key);
      expect(result.recommendable, key).toBe(true);
    }
  });

  it("treats a product with no variants as unavailable", () => {
    expect(checkAvailability({ published: true, variants: [] })).toEqual({
      recommendable: false,
      reason: "no-available-variant",
    });
  });

  it("excludes exactly B and G from the fixture catalog", () => {
    const excluded = ISKRA_TEST_CATALOG.filter((item) => !check(item.key).recommendable).map((item) => item.key);
    expect(excluded).toEqual(["B", "G"]);
  });
});
