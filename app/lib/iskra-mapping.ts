// Maps Shopify recommendation and search results to the shared ISKRA candidate type (step 11).
// Pure: no service calls. A missing image is allowed (ProductCard already handles null images).
// A product returned by several sources keeps every source it came from.

import type { IskraProduct } from "./iskra-types";

/** Where a candidate came from. "vector" is reserved for the step 24–25 merge. */
export const ISKRA_SOURCES = ["related", "complementary", "search", "vector"] as const;
export type IskraSource = (typeof ISKRA_SOURCES)[number];

/** Shared candidate: the ProductCard shape, plus an ID and the sources that returned it. */
export type IskraCandidate = IskraProduct & {
  id: string;
  sources: IskraSource[];
};

/** A product as returned by Shopify with its ID. Matches the ProductCard fields plus id. */
export type IskraSourceProduct = IskraProduct & { id: string };

/** Maps one source's results. Null entries are dropped. Each candidate gets exactly that source. */
export function toCandidates(
  products: readonly (IskraSourceProduct | null | undefined)[] | null | undefined,
  source: IskraSource,
): IskraCandidate[] {
  if (!products) return [];
  const result: IskraCandidate[] = [];
  for (const product of products) {
    if (!product) continue;
    result.push({ ...product, sources: [source] });
  }
  return result;
}

/**
 * Merges candidate lists from several sources. A product appearing more than once becomes one
 * candidate with the union of its sources, in the order they were first seen.
 */
export function mergeCandidates(...lists: readonly (readonly IskraCandidate[])[]): IskraCandidate[] {
  const byId = new Map<string, IskraCandidate>();
  for (const list of lists) {
    for (const candidate of list) {
      const existing = byId.get(candidate.id);
      if (!existing) {
        byId.set(candidate.id, { ...candidate, sources: [...new Set(candidate.sources)] });
        continue;
      }
      const sources = [...existing.sources];
      for (const source of candidate.sources) {
        if (!sources.includes(source)) sources.push(source);
      }
      byId.set(candidate.id, { ...existing, sources });
    }
  }
  return [...byId.values()];
}
