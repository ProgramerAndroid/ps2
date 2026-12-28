import { describe, expect, it } from "vitest";
import { handleIskraInput } from "../../app/lib/iskra-handler";
import { blockNetwork } from "./offline";

blockNetwork();

describe("POST /api/iskra handler (step 9)", () => {
  it("global inspire example works with null message", () => {
    const result = handleIskraInput({ context: "global", action: "inspire", productId: null, message: null });
    expect(result.status).toBe(200);
    expect(result.body).toEqual({ status: "fallback", intent: "explore", products: [] });
  });

  it("product inspire example works with null message and a budget", () => {
    const result = handleIskraInput({
      context: "product",
      action: "inspire",
      productId: "A",
      message: null,
      filters: { maxTotalMinor: 80000, currency: "PLN" },
    });
    expect(result.status).toBe(200);
    expect(result.body).toEqual({ status: "fallback", intent: "complementary", products: [] });
  });

  it("rejects invalid requests with 400 and issues", () => {
    const result = handleIskraInput({ context: "global", action: "chat", productId: null, message: null });
    expect(result.status).toBe(400);
    expect(result.body).toMatchObject({ error: "invalid_request" });
  });
});
