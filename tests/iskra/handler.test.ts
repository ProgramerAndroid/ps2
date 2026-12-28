import { describe, expect, it } from "vitest";
import { handleIskraInput } from "../../app/lib/iskra-handler";
import { readFixtureAliasesAllowed } from "../../app/lib/iskra-config";
import { blockNetwork } from "./offline";

blockNetwork();

describe("POST /api/iskra handler (step 9)", () => {
  it("global inspire example works with null message", () => {
    const result = handleIskraInput({ context: "global", action: "inspire", productId: null, message: null });
    expect(result.status).toBe(200);
    expect(result.body).toEqual({ status: "fallback", intent: "explore", products: [] });
  });

  it("product inspire example works with null message and a budget (test catalog on)", () => {
    const result = handleIskraInput(
      {
        context: "product",
        action: "inspire",
        productId: "A",
        message: null,
        filters: { maxTotalMinor: 80000, currency: "PLN" },
      },
      { allowFixtureAliases: true },
    );
    expect(result.status).toBe(200);
    expect(result.body).toEqual({ status: "fallback", intent: "complementary", products: [] });
  });

  it("rejects fixture aliases by default, so live requests never send A–H to Shopify", () => {
    const input = { context: "product", action: "inspire", productId: "A", message: null };
    const result = handleIskraInput(input);
    expect(result.status).toBe(400);
    expect(result.body).toEqual({
      error: "invalid_request",
      issues: ["productId must be a Shopify Product GID"],
    });
  });

  it("still accepts a Shopify Product GID without the test catalog", () => {
    const result = handleIskraInput({
      context: "product",
      action: "inspire",
      productId: "gid://shopify/Product/1001",
      message: null,
    });
    expect(result.status).toBe(200);
  });

  it("fixture aliases are allowed only when ISKRA_TEST_CATALOG is on", () => {
    expect(readFixtureAliasesAllowed({})).toBe(false);
    expect(readFixtureAliasesAllowed({ ISKRA_TEST_CATALOG: "false" })).toBe(false);
    expect(readFixtureAliasesAllowed({ ISKRA_TEST_CATALOG: " TRUE " })).toBe(true);
    expect(readFixtureAliasesAllowed({ ISKRA_TEST_CATALOG: "1" })).toBe(true);
    expect(readFixtureAliasesAllowed(null)).toBe(false);
  });

  it("rejects invalid requests with 400 and issues", () => {
    const result = handleIskraInput({ context: "global", action: "chat", productId: null, message: null });
    expect(result.status).toBe(400);
    expect(result.body).toMatchObject({ error: "invalid_request" });
  });
});
