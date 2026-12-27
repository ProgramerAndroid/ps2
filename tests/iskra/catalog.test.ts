import { describe, expect, it, vi } from "vitest";

import {
  fixtureProductId,
  getIskraFixture,
  ISKRA_TEST_CATALOG,
} from "./catalog.fixture";
import { blockNetwork } from "./offline";

blockNetwork();

describe("ISKRA A–H test catalog (offline)", () => {
  it("contains exactly A through H", () => {
    expect(ISKRA_TEST_CATALOG.map((item) => item.key)).toEqual([
      "A", "B", "C", "D", "E", "F", "G", "H",
    ]);
  });

  it("uses distinct product and variant IDs in Shopify GID format", () => {
    const productIds = ISKRA_TEST_CATALOG.map((item) => fixtureProductId(item.key));
    const variantIds = ISKRA_TEST_CATALOG.flatMap((item) =>
      item.variants.map((variant) => variant.id),
    );
    expect(new Set(productIds).size).toBe(productIds.length);
    expect(new Set(variantIds).size).toBe(variantIds.length);
    for (const id of [...productIds, ...variantIds]) {
      expect(id).toMatch(/^gid:\/\/shopify\/(Product|ProductVariant)\/\d+$/);
    }
  });

  it("prices every product in PLN with the expected amounts", () => {
    const expected: Record<string, string> = {
      A: "490.00", B: "390.00", C: "650.00", D: "120.00",
      E: "720.00", F: "180.00", G: "250.00", H: "350.00",
    };
    for (const item of ISKRA_TEST_CATALOG) {
      const price = item.product.priceRange.minVariantPrice;
      expect(price.currencyCode).toBe("PLN");
      expect(price.amount).toBe(expected[item.key]);
    }
  });

  it("marks B sold, G unpublished, and F with S unavailable and M available", () => {
    expect(getIskraFixture("B").product.availableForSale).toBe(false);
    expect(getIskraFixture("B").published).toBe(true);
    expect(getIskraFixture("G").published).toBe(false);
    const sizes = Object.fromEntries(
      getIskraFixture("F").variants.map((variant) => [variant.title, variant.availableForSale]),
    );
    expect(sizes).toEqual({ S: false, M: true });
    expect(getIskraFixture("F").product.availableForSale).toBe(true);
  });

  it("makes no network calls while reading the catalog", () => {
    expect(ISKRA_TEST_CATALOG.map((item) => item.product.title)).toHaveLength(8);
    expect(vi.mocked(globalThis.fetch).mock.calls).toHaveLength(0);
  });
});
