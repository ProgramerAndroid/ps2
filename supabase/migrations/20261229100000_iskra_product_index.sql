-- ISKRA product text index (step 17).
-- One row per store, product, language, text version and embedding model. Re-running the same
-- write must update the existing row (INSERT ... ON CONFLICT ... DO UPDATE), never add another.
-- Access control (RLS, backend-only grants) is step 18; the search RPC is step 19.

create extension if not exists vector;

create table if not exists public.iskra_product_index (
  id bigint generated always as identity primary key,
  store_domain text not null check (length(store_domain) > 0),
  -- Shopify Product GID, the only product identifier stored (fixture aliases A–H are never written).
  product_id text not null check (product_id ~ '^gid://shopify/Product/[0-9]+$'),
  language text not null check (language in ('en', 'pl')),
  text_version integer not null check (text_version > 0),
  embedding_model text not null check (length(embedding_model) > 0),
  -- Must match the vector column; kept as data so the index version (step 16) is explicit.
  dimensions integer not null default 1536 check (dimensions = 1536),
  content_hash text not null check (length(content_hash) > 0),
  embedding vector(1536) not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint iskra_product_index_version_key
    unique (store_domain, product_id, language, text_version, embedding_model)
);

-- Cosine distance (<=>) search, used by the RPC in step 19.
create index if not exists iskra_product_index_embedding_cosine
  on public.iskra_product_index using hnsw (embedding vector_cosine_ops);
