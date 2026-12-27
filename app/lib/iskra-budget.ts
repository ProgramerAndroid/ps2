// Exact price arithmetic for ISKRA budgets. Amounts are held as integers in the smallest
// currency unit (grosze for PLN), so no floating-point rounding affects a budget check.
// Pure functions only, no network calls.

export type MoneyInput = {
  /** Decimal string from the Storefront API, e.g. "650.00". */
  amount: string;
  currencyCode: string;
};

export type MinorMoneyResult =
  | { ok: true; minor: number; currencyCode: string }
  | { ok: false; reason: "invalid-amount" | "unknown-currency" };

export type SumResult =
  | { ok: true; minor: number; currencyCode: string }
  | { ok: false; reason: "invalid-amount" | "unknown-currency" | "mixed-currency" | "empty" };

/** Number of minor-unit digits for a currency (PLN -> 2, JPY -> 0), or null if unknown. */
export function currencyExponent(currencyCode: string): number | null {
  try {
    const { maximumFractionDigits } = new Intl.NumberFormat("en", {
      style: "currency",
      currency: currencyCode,
    }).resolvedOptions();
    return typeof maximumFractionDigits === "number" ? maximumFractionDigits : null;
  } catch {
    return null;
  }
}

/** Converts a Storefront decimal amount into integer minor units without floating point. */
export function toMinorUnits(money: MoneyInput): MinorMoneyResult {
  const exponent = currencyExponent(money.currencyCode);
  if (exponent === null) return { ok: false, reason: "unknown-currency" };

  const match = /^(\d+)(?:\.(\d+))?$/.exec(money.amount);
  if (!match) return { ok: false, reason: "invalid-amount" };

  const whole = match[1];
  const fraction = match[2] ?? "";
  if (fraction.length > exponent) return { ok: false, reason: "invalid-amount" };

  const minor = Number(whole + fraction.padEnd(exponent, "0"));
  if (!Number.isSafeInteger(minor)) return { ok: false, reason: "invalid-amount" };

  return { ok: true, minor, currencyCode: money.currencyCode };
}

/** Sums amounts in one currency. Mixed currencies are rejected, never converted. */
export function sumMinorUnits(items: readonly MoneyInput[]): SumResult {
  if (items.length === 0) return { ok: false, reason: "empty" };

  let total = 0;
  let currencyCode: string | null = null;
  for (const item of items) {
    if (currencyCode !== null && item.currencyCode !== currencyCode) {
      return { ok: false, reason: "mixed-currency" };
    }
    const converted = toMinorUnits(item);
    if (!converted.ok) return converted;
    total += converted.minor;
    currencyCode = converted.currencyCode;
  }
  if (!Number.isSafeInteger(total) || currencyCode === null) {
    return { ok: false, reason: "invalid-amount" };
  }
  return { ok: true, minor: total, currencyCode };
}

/** True when the total is within the budget. Both values must be in the same minor unit. */
export function fitsBudget(totalMinor: number, budgetMinor: number): boolean {
  return totalMinor <= budgetMinor;
}
