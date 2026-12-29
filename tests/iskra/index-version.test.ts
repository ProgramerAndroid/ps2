import { describe, expect, it } from "vitest";
import {
  CURRENT_INDEX_VERSION,
  ISKRA_EMBEDDING_DIMENSIONS,
  ISKRA_EMBEDDING_MODEL,
  ISKRA_TEXT_VERSION,
  indexVersionKey,
  needsReindex,
  type IskraIndexVersion,
} from "../../app/lib/iskra-index-version";

const stored: IskraIndexVersion = { ...CURRENT_INDEX_VERSION };

describe("ISKRA index versions (step 16)", () => {
  it("does not reindex when the stored version matches the current one", () => {
    expect(needsReindex({ ...stored })).toBe(false);
  });

  it("reindexes when no stored version exists", () => {
    expect(needsReindex(null)).toBe(true);
    expect(needsReindex(undefined)).toBe(true);
  });

  it("triggers reindexing when the embedding model changes", () => {
    expect(needsReindex({ ...stored, model: "text-embedding-3-large" })).toBe(true);
  });

  it("triggers reindexing when the language changes", () => {
    expect(needsReindex({ ...stored, language: "pl" })).toBe(true);
  });

  it("triggers reindexing when the vector dimensions change", () => {
    expect(needsReindex({ ...stored, dimensions: 512 })).toBe(true);
  });

  it("triggers reindexing when the text version changes", () => {
    expect(needsReindex({ ...stored, textVersion: stored.textVersion + 1 })).toBe(true);
  });

  it("compares against an explicit current version, not only the default", () => {
    const current: IskraIndexVersion = { ...stored, model: "text-embedding-3-large" };
    expect(needsReindex({ ...stored }, current)).toBe(true);
    expect(needsReindex({ ...current }, current)).toBe(false);
  });

  it("builds a stable key with every version field", () => {
    expect(indexVersionKey(stored)).toBe(
      `text:${ISKRA_TEXT_VERSION}|model:${ISKRA_EMBEDDING_MODEL}|lang:en|dim:${ISKRA_EMBEDDING_DIMENSIONS}`,
    );
    expect(indexVersionKey(stored)).toBe(indexVersionKey({ ...stored }));
  });

  it("uses the embedding model and size from step 20 and the pgvector column from step 17", () => {
    expect(ISKRA_EMBEDDING_MODEL).toBe("text-embedding-3-small");
    expect(ISKRA_EMBEDDING_DIMENSIONS).toBe(1536);
  });
});
