import { describe, expect, it } from "vitest";
import { fitsBudget, sumMinorUnits, toMinorUnits } from "../../app/lib/iskra-budget";
import { getIskraFixture } from "./catalog.fixture";
import { blockNetwork } from "./offline";

blockNetwork();

const pln = (amount: string) => ({ amount, currencyCode: "PLN" });

describe("ISKRA budget arithmetic", () => {
  it("converts Storefront decimal amounts to grosze exactly", () => {
    expect(toMinorUnits(pln("650.00"))).toEqual({ ok: true, minor: 65000, currencyCode: "PLN" });
    expect(toMinorUnits(pln("0.10"))).toEqual({ ok: true, minor: 10, currencyCode: "PLN" });
    expect(toMinorUnits(pln("12"))).toEqual({ ok: true, minor: 1200, currencyCode: "PLN" });
  });

  it("rejects malformed amounts, negatives, and too many decimals", () => {
    expect(toMinorUnits(pln("-1.00")).ok).toBe(false);
    expect(toMinorUnits(pln("1.234")).ok).toBe(false);
    expect(toMinorUnits(pln("abc")).ok).toBe(false);
    expect(toMinorUnits(pln("")).ok).toBe(false);
  });

  it("rejects unknown currency codes", () => {
    expect(toMinorUnits({ amount: "10.00", currencyCode: "XXX-NOPE" })).toEqual({
      ok: false,
      reason: "unknown-currency",
    });
  });

  it("refuses to add mixed currencies", () => {
    const result = sumMinorUnits([pln("10.00"), { amount: "10.00", currencyCode: "EUR" }]);
    expect(result).toEqual({ ok: false, reason: "mixed-currency" });
  });

  it("returns empty for an empty list", () => {
    expect(sumMinorUnits([])).toEqual({ ok: false, reason: "empty" });
  });

  it("C + D (PLN 650 + PLN 120) fits an 800 budget but exceeds 750", () => {
    const c = getIskraFixture("C").product.priceRange.minVariantPrice;
    const d = getIskraFixture("D").product.priceRange.minVariantPrice;
    const sum = sumMinorUnits([c, d]);
    expect(sum).toEqual({ ok: true, minor: 77000, currencyCode: "PLN" });
    if (!sum.ok) throw new Error("sum failed");
    expect(fitsBudget(sum.minor, 800 * 100)).toBe(true);
    expect(fitsBudget(sum.minor, 750 * 100)).toBe(false);
  });
});
