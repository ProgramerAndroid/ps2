-- AI Cost Guard ledger (KURATOR step 5). Every paid OpenAI call gets one row here. The counters for
-- minute, hour, day, month and session limits are read from this table, so they survive Hydrogen
-- restarts and are shared by every instance. Money is stored as integer micro-USD (1 USD = 1,000,000).
-- Periods use UTC dates.

create table if not exists public.ai_cost_ledger (
  id bigint generated always as identity primary key,
  store_domain text not null check (char_length(store_domain) between 1 and 255),
  -- Where the call came from. Every paid path must use one of these scopes (steps 6-7).
  scope text not null check (scope in ('chat', 'embedding', 'import', 'webhook')),
  -- Unique per call attempt. A retry reuses or creates its own key, so one key never counts twice.
  call_key text not null check (char_length(call_key) between 1 and 200),
  request_id text check (request_id is null or char_length(request_id) <= 200),
  session_id text check (session_id is null or char_length(session_id) <= 200),
  model text not null check (char_length(model) between 1 and 100),
  -- reserved: quota held before the call. settled: actual cost known. unknown: cost uncertain, kept
  -- until reconciliation. released: no OpenAI request was sent, so the reservation is returned.
  status text not null default 'reserved'
    check (status in ('reserved', 'settled', 'unknown', 'released')),
  reserved_micro_usd bigint not null check (reserved_micro_usd >= 0),
  settled_micro_usd bigint check (settled_micro_usd is null or settled_micro_usd >= 0),
  input_tokens integer check (input_tokens is null or input_tokens >= 0),
  output_tokens integer check (output_tokens is null or output_tokens >= 0),
  period_day date not null default ((now() at time zone 'UTC')::date),
  period_month date not null default (date_trunc('month', now() at time zone 'UTC')::date),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ai_cost_ledger_call_key_unique unique (store_domain, call_key),
  constraint ai_cost_ledger_settled_has_cost
    check (status <> 'settled' or settled_micro_usd is not null)
);

create index if not exists ai_cost_ledger_store_day_idx
  on public.ai_cost_ledger (store_domain, period_day);
create index if not exists ai_cost_ledger_store_month_idx
  on public.ai_cost_ledger (store_domain, period_month);
create index if not exists ai_cost_ledger_store_session_idx
  on public.ai_cost_ledger (store_domain, session_id);

-- Row level security, same pattern as the index (step 24). No policies, so anon and authenticated
-- see no rows and cannot write. Privileges are revoked as well, so a policy added later cannot
-- expose the ledger by accident.
alter table public.ai_cost_ledger enable row level security;
alter table public.ai_cost_ledger force row level security;

revoke all on table public.ai_cost_ledger from public, anon, authenticated;
revoke all on sequence public.ai_cost_ledger_id_seq from public, anon, authenticated;

-- The backend uses service_role. The ledger is append-only in practice: no delete grant, so a
-- counter cannot be reset by removing rows.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant select, insert, update on table public.ai_cost_ledger to service_role;
    grant usage, select on sequence public.ai_cost_ledger_id_seq to service_role;
  end if;
end
$$;
