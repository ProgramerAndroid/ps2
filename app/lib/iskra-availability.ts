// Publication and variant availability checks for ISKRA recommendations.
// Shopify is the source of truth: callers pass values read from the Storefront API.
// Pure functions only, no network calls.

export type IskraVariantAvailability = {
  id: string;
  availableForSale: boolean;
};

export type IskraCandidateAvailability = {
  /** True when the product is returned for the store's channel (not unpublished). */
  published: boolean;
  variants: readonly IskraVariantAvailability[];
};

export type IskraAvailabilityResult =
  | { recommendable: true; availableVariants: IskraVariantAvailability[] }
  | { recommendable: false; reason: "unpublished" | "no-available-variant" };

/**
 * A product is recommendable only if it is published and at least one variant is
 * available. Unavailable variants (e.g. size S of F) are removed; the product stays
 * if another variant (size M) is available.
 */
export function checkAvailability(candidate: IskraCandidateAvailability): IskraAvailabilityResult {
  if (!candidate.published) {
    return { recommendable: false, reason: "unpublished" };
  }
  const availableVariants = candidate.variants.filter((variant) => variant.availableForSale);
  if (availableVariants.length === 0) {
    return { recommendable: false, reason: "no-available-variant" };
  }
  return { recommendable: true, availableVariants };
}
