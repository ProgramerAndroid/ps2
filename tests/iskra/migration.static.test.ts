// Static guard for the step 17 migration. It checks the SQL text only. The behavioural test
// (repeated writes create no duplicates) needs a running PostgreSQL with pgvector and is not run here.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync(
  new URL("../../supabase/migrations/20261229100000_iskra_product_index.sql", import.meta.url),
  "utf8",
);

describe("ISKRA index migration (step 17, static)", () => {
  it("enables pgvector and stores embeddings as vector(1536)", () => {
    expect(sql).toMatch(/create extension if not exists vector;/);
    expect(sql).toMatch(/embedding vector\(1536\) not null/);
  });

  it("makes store, product, language, text version and model a unique key", () => {
    expect(sql).toMatch(
      /unique \(store_domain, product_id, language, text_version, embedding_model\)/,
    );
  });

  it("indexes embeddings for cosine distance", () => {
    expect(sql).toMatch(/using hnsw \(embedding vector_cosine_ops\)/);
  });
});
