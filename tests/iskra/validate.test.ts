import { describe, expect, it } from "vitest";
import { ISKRA_MAX_QUERY_LENGTH, parseIskraRequest } from "../../app/lib/iskra-schema";
import { blockNetwork } from "./offline";

blockNetwork();

const PRODUCT_A = "gid://shopify/Product/1001";

describe("ISKRA request validation", () => {
  it("accepts a valid explore request without a product ID", () => {
    const result = parseIskraRequest({ mode: "explore", locale: "en", query: "lamp" });
    expect(result.success).toBe(true);
  });

  it("accepts similar and complementary requests with a product ID", () => {
    expect(parseIskraRequest({ mode: "similar", locale: "pl", productId: PRODUCT_A }).success).toBe(true);
    expect(parseIskraRequest({ mode: "complementary", locale: "en", productId: PRODUCT_A }).success).toBe(true);
  });

  it("rejects a negative budget", () => {
    const result = parseIskraRequest({ mode: "explore", locale: "en", budget: -1 });
    expect(result.success).toBe(false);
  });

  it("accepts a zero budget and rejects a fractional one", () => {
    expect(parseIskraRequest({ mode: "explore", locale: "en", budget: 0 }).success).toBe(true);
    expect(parseIskraRequest({ mode: "explore", locale: "en", budget: 10.5 }).success).toBe(false);
  });

  it("rejects an unknown mode", () => {
    const result = parseIskraRequest({ mode: "random", locale: "en" });
    expect(result.success).toBe(false);
  });

  it("rejects similar or complementary without a product ID", () => {
    expect(parseIskraRequest({ mode: "similar", locale: "en" }).success).toBe(false);
    expect(parseIskraRequest({ mode: "complementary", locale: "en" }).success).toBe(false);
  });

  it("rejects a product ID that is not a Shopify Product GID", () => {
    const result = parseIskraRequest({ mode: "similar", locale: "en", productId: "ProductVariant/2001" });
    expect(result.success).toBe(false);
  });

  it("rejects text over 500 characters and accepts exactly 500", () => {
    const at = "a".repeat(ISKRA_MAX_QUERY_LENGTH);
    const over = "a".repeat(ISKRA_MAX_QUERY_LENGTH + 1);
    expect(parseIskraRequest({ mode: "explore", locale: "en", query: at }).success).toBe(true);
    expect(parseIskraRequest({ mode: "explore", locale: "en", query: over }).success).toBe(false);
  });

  it("rejects an unsupported locale", () => {
    const result = parseIskraRequest({ mode: "explore", locale: "de" });
    expect(result.success).toBe(false);
  });

  it("returns readable issues and never throws on non-object input", () => {
    const result = parseIskraRequest(null);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.issues.length).toBeGreaterThan(0);
    }
  });
});
