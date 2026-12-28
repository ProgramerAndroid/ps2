import { describe, expect, it } from "vitest";
import { ISKRA_MAX_QUERY_LENGTH, parseIskraRequest } from "../../app/lib/iskra-schema";
import { blockNetwork } from "./offline";

blockNetwork();

const PRODUCT_GID = "gid://shopify/Product/1001";

describe("ISKRA request validation (step 4)", () => {
  it("accepts global inspire with null productId and message", () => {
    expect(parseIskraRequest({ context: "global", action: "inspire", productId: null, message: null }).success).toBe(true);
  });

  it("accepts product inspire with a fixture alias or a Shopify GID", () => {
    expect(parseIskraRequest({ context: "product", action: "inspire", productId: "A", message: null }).success).toBe(true);
    expect(parseIskraRequest({ context: "product", action: "inspire", productId: PRODUCT_GID, message: null }).success).toBe(true);
  });

  it("requires message text only for chat", () => {
    expect(parseIskraRequest({ context: "global", action: "chat", productId: null, message: null }).success).toBe(false);
    expect(parseIskraRequest({ context: "global", action: "chat", productId: null, message: "   " }).success).toBe(false);
    expect(parseIskraRequest({ context: "global", action: "chat", productId: null, message: "lamp" }).success).toBe(true);
  });

  it("rejects unknown context and action values", () => {
    expect(parseIskraRequest({ context: "home", action: "inspire", productId: null, message: null }).success).toBe(false);
    expect(parseIskraRequest({ context: "global", action: "search", productId: null, message: null }).success).toBe(false);
  });

  it("rejects unknown fields such as a client-sent intent", () => {
    const result = parseIskraRequest({ context: "global", action: "inspire", productId: null, message: null, intent: "similar" });
    expect(result.success).toBe(false);
  });

  it("rejects a negative budget and accepts zero", () => {
    const base = { context: "global", action: "inspire", productId: null, message: null };
    expect(parseIskraRequest({ ...base, filters: { maxTotalMinor: -1, currency: "PLN" } }).success).toBe(false);
    expect(parseIskraRequest({ ...base, filters: { maxTotalMinor: 0, currency: "PLN" } }).success).toBe(true);
  });

  it("rejects a fractional budget and a budget without a currency", () => {
    const base = { context: "global", action: "inspire", productId: null, message: null };
    expect(parseIskraRequest({ ...base, filters: { maxTotalMinor: 10.5, currency: "PLN" } }).success).toBe(false);
    expect(parseIskraRequest({ ...base, filters: { maxTotalMinor: 80000 } }).success).toBe(false);
    expect(parseIskraRequest({ ...base, filters: { maxTotalMinor: 80000, currency: "pln" } }).success).toBe(false);
  });

  it("accepts the step 9 product example with a budget", () => {
    const result = parseIskraRequest({
      context: "product",
      action: "inspire",
      productId: "A",
      message: null,
      filters: { maxTotalMinor: 80000, currency: "PLN" },
    });
    expect(result.success).toBe(true);
  });

  it("rejects a product request without productId and a global request with one", () => {
    expect(parseIskraRequest({ context: "product", action: "inspire", productId: null, message: null }).success).toBe(false);
    expect(parseIskraRequest({ context: "global", action: "inspire", productId: "A", message: null }).success).toBe(false);
  });

  it("rejects malformed product IDs", () => {
    for (const productId of ["Z", "gid://shopify/Order/1", "gid://shopify/Product/abc", "AB"]) {
      expect(parseIskraRequest({ context: "product", action: "inspire", productId, message: null }).success).toBe(false);
    }
  });

  it("accepts a message of exactly 500 characters and rejects 501", () => {
    const base = { context: "global", action: "chat", productId: null };
    expect(parseIskraRequest({ ...base, message: "a".repeat(ISKRA_MAX_QUERY_LENGTH) }).success).toBe(true);
    expect(parseIskraRequest({ ...base, message: "a".repeat(ISKRA_MAX_QUERY_LENGTH + 1) }).success).toBe(false);
  });

  it("rejects an unknown locale", () => {
    expect(parseIskraRequest({ context: "global", action: "inspire", productId: null, message: null, locale: "de" }).success).toBe(false);
  });

  it("returns issues instead of throwing for null or non-object input", () => {
    const result = parseIskraRequest(null);
    expect(result.success).toBe(false);
    if (!result.success) expect(result.issues.length).toBeGreaterThan(0);
  });
});
