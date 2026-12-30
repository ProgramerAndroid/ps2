-- ISKRA index access control (step 18). The index is written and read only by the TypeScript
-- backend, which uses the service role. Browsers and anonymous clients get no access.

alter table public.iskra_product_index enable row level security;
alter table public.iskra_product_index force row level security;

-- No policies on purpose: with RLS on and no policy, anon and authenticated see no rows and
-- cannot write. The privileges are also revoked so that a missing policy cannot expose data later.
revoke all on table public.iskra_product_index from public, anon, authenticated;
revoke all on sequence public.iskra_product_index_id_seq from public, anon, authenticated;

-- The backend role. Supabase provides service_role; the guard keeps the migration usable in a
-- plain PostgreSQL test database that does not have it.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant select, insert, update, delete on table public.iskra_product_index to service_role;
    grant usage, select on sequence public.iskra_product_index_id_seq to service_role;
  end if;
end
$$;
