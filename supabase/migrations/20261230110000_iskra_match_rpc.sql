-- ISKRA vector search RPC (step 19). Returns the nearest active product texts by cosine distance
-- (<=>) for one store, language, text version and embedding model. Only the backend role may run it.

create or replace function public.iskra_match_product_text(
  p_store_domain text,
  p_language text,
  p_text_version integer,
  p_embedding_model text,
  p_query vector(1536),
  p_match_count integer default 20
)
returns table (product_id text, distance double precision)
language sql
stable
security invoker
set search_path = public
as $$
  select i.product_id, (i.embedding <=> p_query)::double precision as distance
  from public.iskra_product_index i
  where i.store_domain = p_store_domain
    and i.language = p_language
    and i.text_version = p_text_version
    and i.embedding_model = p_embedding_model
    and i.is_active
  order by i.embedding <=> p_query
  -- At most 20 candidates, as the ranking step (step 28) allows.
  limit least(greatest(p_match_count, 1), 20);
$$;

-- Functions are executable by PUBLIC by default; close that for client roles.
revoke all on function public.iskra_match_product_text(text, text, integer, text, vector, integer)
  from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.iskra_match_product_text(text, text, integer, text, vector, integer)
      to service_role;
  end if;
end
$$;
