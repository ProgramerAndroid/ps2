// Version identity of an ISKRA text index entry (step 16). An index row is valid only for the
// exact text version, embedding model, language and vector size it was built with. Changing any
// of these means the stored vector must be regenerated. Pure functions, no network calls.

import type { Locale } from "./i18n";

/** Bump when buildIskraText (step 15) changes what it outputs. */
export const ISKRA_TEXT_VERSION = 1;

/** Embedding model used for the index (step 20). */
export const ISKRA_EMBEDDING_MODEL = "text-embedding-3-small";

/** Vector size stored in pgvector vector(1536) (step 17). */
export const ISKRA_EMBEDDING_DIMENSIONS = 1536;

export type IskraIndexVersion = {
  textVersion: number;
  model: string;
  language: Locale;
  dimensions: number;
};

export const CURRENT_INDEX_VERSION: IskraIndexVersion = {
  textVersion: ISKRA_TEXT_VERSION,
  model: ISKRA_EMBEDDING_MODEL,
  language: "en",
  dimensions: ISKRA_EMBEDDING_DIMENSIONS,
};

/** Stable string key, e.g. "text:1|model:text-embedding-3-small|lang:en|dim:1536". */
export function indexVersionKey(version: IskraIndexVersion): string {
  return [
    `text:${version.textVersion}`,
    `model:${version.model}`,
    `lang:${version.language}`,
    `dim:${version.dimensions}`,
  ].join("|");
}

/**
 * True when a stored entry must be regenerated. A missing stored version always needs an index.
 * Any difference in text version, model, language or dimensions needs a reindex.
 */
export function needsReindex(
  stored: IskraIndexVersion | null | undefined,
  current: IskraIndexVersion = CURRENT_INDEX_VERSION,
): boolean {
  if (!stored) return true;
  return indexVersionKey(stored) !== indexVersionKey(current);
}
