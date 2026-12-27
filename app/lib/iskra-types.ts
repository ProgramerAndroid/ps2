// Shared types for the ISKRA curator (Explore panel). Types only: no runtime calls.
// Product results reuse the ProductCard data shape so cards render them without mapping.

import type { ProductCardData } from "~/components/ProductCard";
import type { Locale } from "~/lib/i18n";

/** Product shape rendered by ProductCard. */
export type IskraProduct = ProductCardData;

export const ISKRA_MODES = ["explore", "similar", "complementary"] as const;
export type IskraMode = (typeof ISKRA_MODES)[number];

export const ISKRA_STATUSES = ["ok", "empty", "fallback"] as const;
export type IskraStatus = (typeof ISKRA_STATUSES)[number];

type IskraRequestBase = {
  locale: Locale;
  query?: string;
};

/** Explore works without a product ID; it may still receive one. */
export type IskraExploreRequest = IskraRequestBase & {
  mode: "explore";
  productId?: string;
};

/** Similar and complementary need the current product ID. */
export type IskraProductRequest = IskraRequestBase & {
  mode: "similar" | "complementary";
  productId: string;
};

export type IskraRequest = IskraExploreRequest | IskraProductRequest;

export type IskraResponse = {
  status: IskraStatus;
  mode: IskraMode;
  products: IskraProduct[];
};
