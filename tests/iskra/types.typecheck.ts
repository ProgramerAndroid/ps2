// Compile-time checks for step 1. Run with `npx tsc --noEmit`; no runtime test.
// Both PL and EN locales must type-check, and invalid values must be rejected.

import type { Locale } from "~/lib/i18n";
import type { IskraRequest, IskraResponse } from "~/lib/iskra-types";

const pl: Locale = "pl";
const en: Locale = "en";

export const globalInspire: IskraRequest = {
  context: "global",
  action: "inspire",
  productId: null,
  message: null,
};

export const productInspire: IskraRequest = {
  context: "product",
  action: "inspire",
  productId: "A",
  message: null,
  filters: { maxTotalMinor: 80000, currency: "PLN" },
};

export const globalChatPl: IskraRequest = {
  context: "global",
  action: "chat",
  productId: null,
  message: "lampa do 500 zł",
  locale: pl,
};

export const productChatEn: IskraRequest = {
  context: "product",
  action: "chat",
  productId: "A",
  message: "what goes with this?",
  locale: en,
};

// @ts-expect-error unknown context
export const badContext: IskraRequest = { context: "home", action: "inspire", productId: null, message: null };

// @ts-expect-error unknown action
export const badAction: IskraRequest = { context: "global", action: "search", productId: null, message: null };

// @ts-expect-error unsupported locale
export const badLocale: IskraRequest = { context: "global", action: "inspire", productId: null, message: null, locale: "de" };

// @ts-expect-error client may not send an intent; it is derived server-side
export const clientIntent: IskraRequest = { context: "global", action: "inspire", productId: null, message: null, intent: "explore" };

// @ts-expect-error message is required in the shape (null is allowed, omission is not)
export const missingMessage: IskraRequest = { context: "global", action: "inspire", productId: null };

export function responseStatusCheck(response: IskraResponse): boolean {
  return response.status === "ok" || response.status === "empty" || response.status === "fallback";
}
