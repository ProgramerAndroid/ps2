// Shared types for the ISKRA curator (Explore panel and product inspire). Types only: no runtime calls.
// Product results reuse the ProductCard data shape so cards render them without mapping.

import type { ProductCardData } from "~/components/ProductCard";
import type { Locale } from "~/lib/i18n";

/** Product shape rendered by ProductCard. */
export type IskraProduct = ProductCardData;

/** Where the request comes from: the home modal (global) or a product page (product). */
export const ISKRA_CONTEXTS = ["global", "product"] as const;
export type IskraContext = (typeof ISKRA_CONTEXTS)[number];

/** What the user asked for: a themed suggestion ("inspire") or a typed question ("chat"). */
export const ISKRA_ACTIONS = ["inspire", "chat"] as const;
export type IskraAction = (typeof ISKRA_ACTIONS)[number];

/** Internal intent, derived server-side from context, action, and message (step 8). Never sent by the client. */
export const ISKRA_INTENTS = ["explore", "similar", "complementary"] as const;
export type IskraIntent = (typeof ISKRA_INTENTS)[number];

export const ISKRA_STATUSES = ["ok", "empty", "fallback"] as const;
export type IskraStatus = (typeof ISKRA_STATUSES)[number];

/**
 * Optional budget filter. Amounts are integers in the smallest unit of `currency`
 * (e.g. maxTotalMinor 80000 with currency "PLN" = PLN 800). Covers recommended accessories only.
 */
export type IskraFilters = {
  maxTotalMinor?: number;
  currency?: string;
};

/** One POST /api/iskra body. `message` is required only for chat (step 4). */
export type IskraRequest = {
  context: IskraContext;
  action: IskraAction;
  /** Shopify product ID or fixture alias (A–H). Null for global requests. */
  productId: string | null;
  message: string | null;
  filters?: IskraFilters;
  /** Optional; the server may derive the language from the storefront locale instead. */
  locale?: Locale;
};

export type IskraResponse = {
  status: IskraStatus;
  intent: IskraIntent;
  products: IskraProduct[];
};
