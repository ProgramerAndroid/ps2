import { describe, expect, it } from "vitest";
import { deriveIntent } from "../../app/lib/iskra-intent";
import type { IskraRequest } from "../../app/lib/iskra-types";
import { fixtureProductId } from "./catalog.fixture";
import { blockNetwork } from "./offline";

blockNetwork();

const A = fixtureProductId("A");

describe("ISKRA intent derivation (step 8)", () => {
  it("global inspire uses explore without an ID", () => {
    const request: IskraRequest = { context: "global", action: "inspire", productId: null, message: null };
    expect(deriveIntent(request)).toEqual({ ok: true, intent: "explore", productId: null });
  });

  it("global chat also uses explore", () => {
    const request: IskraRequest = { context: "global", action: "chat", productId: null, message: "lamps" };
    expect(deriveIntent(request)).toEqual({ ok: true, intent: "explore", productId: null });
  });

  it("product inspire requires a valid ID and derives complementary for A", () => {
    const request: IskraRequest = { context: "product", action: "inspire", productId: A, message: null };
    expect(deriveIntent(request)).toEqual({ ok: true, intent: "complementary", productId: A });
  });

  it("product inspire without an ID is rejected", () => {
    const request: IskraRequest = { context: "product", action: "inspire", productId: null, message: null };
    expect(deriveIntent(request).ok).toBe(false);
  });

  it("an explicit similar request derives similar, in English and Polish", () => {
    const en: IskraRequest = { context: "product", action: "chat", productId: A, message: "show me something similar" };
    const pl: IskraRequest = { context: "product", action: "chat", productId: A, message: "pokaż podobne lampy" };
    expect(deriveIntent(en)).toEqual({ ok: true, intent: "similar", productId: A });
    expect(deriveIntent(pl)).toEqual({ ok: true, intent: "similar", productId: A });
  });

  it("a product chat without an explicit similar request stays complementary", () => {
    const request: IskraRequest = { context: "product", action: "chat", productId: A, message: "what goes with it?" };
    expect(deriveIntent(request)).toEqual({ ok: true, intent: "complementary", productId: A });
  });

  it("a global request carrying a product ID is rejected", () => {
    const request: IskraRequest = { context: "global", action: "inspire", productId: A, message: null };
    expect(deriveIntent(request).ok).toBe(false);
  });
});
