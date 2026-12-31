-- AI Cost Guard reservations (KURATOR step 6). Before each paid call the backend calls
-- public.iskra_reserve_ai_cost. The function runs in one transaction: it takes a per-store lock,
-- checks every limit and budget, and inserts a 'reserved' ledger row only when all checks pass.
-- Concurrent callers for the same store run one at a time, so they cannot exceed the budget.
-- Money is integer micro-USD (1 USD = 1,000,000). Rates are micro-USD per 1M tokens.

-- Model rates. A model without a row blocks paid calls (reason 'rate_missing').
create table if not exists public.ai_model_rates (
  model text not null check (char_length(model) between 1 and 100),
  effective_from date not null,
  input_micro_per_mtok bigint not null check (input_micro_per_mtok >= 0),
  output_micro_per_mtok bigint not null check (output_micro_per_mtok >= 0),
  source text not null check (char_length(source) between 1 and 500),
  primary key (model, effective_from)
);

alter table public.ai_model_rates enable row level security;
alter table public.ai_model_rates force row level security;
revoke all on table public.ai_model_rates from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant select on table public.ai_model_rates to service_role;
  end if;
end
$$;

-- Seed rates, checked against the OpenAI model pages on 2026-12-31. Prices change; add a new row
-- with a later effective_from instead of editing these.
insert into public.ai_model_rates (model, effective_from, input_micro_per_mtok, output_micro_per_mtok, source)
values
  ('gpt-5-nano', date '2026-12-31', 50000, 400000,
   'https://developers.openai.com/api/docs/models/gpt-5-nano: $0.05 input, $0.40 output per 1M; page marks model as shut down'),
  ('text-embedding-3-small', date '2026-12-31', 20000, 0,
   'https://developers.openai.com/api/docs/models/text-embedding-3-small: $0.02 input per 1M')
on conflict (model, effective_from) do nothing;

-- The reservation function. Returns jsonb:
--   {"allowed": true, "ledger_id": n, "reserved_micro_usd": n}
--   {"allowed": false, "reason": "..."}
-- Limits come from the validated AI config (step 4) as jsonb with these keys:
--   calls_per_minute, calls_per_hour, calls_per_day, calls_per_session, calls_per_request,
--   max_input_tokens, max_output_tokens, daily_budget_micro, monthly_budget_micro.
-- Any SQL error (missing limit, bad scope, constraint failure) raises, the transaction rolls back,
-- and nothing is reserved. The caller treats an error as a block.
create or replace function public.iskra_reserve_ai_cost(
  p_store_domain text,
  p_scope text,
  p_call_key text,
  p_model text,
  p_request_id text,
  p_session_id text,
  p_input_tokens integer,
  p_output_tokens integer,
  p_limits jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'UTC')::date;
  v_month date := date_trunc('month', now() at time zone 'UTC')::date;
  v_in_rate bigint;
  v_out_rate bigint;
  v_max_cost bigint;
  v_count integer;
  v_spend bigint;
  v_id bigint;
  v_key text;
begin
  if p_store_domain is null or p_scope is null or p_call_key is null or p_model is null
     or p_request_id is null or p_input_tokens is null or p_output_tokens is null then
    raise exception 'iskra_reserve_ai_cost: required argument is null';
  end if;
  if p_input_tokens < 0 or p_output_tokens < 0 then
    raise exception 'iskra_reserve_ai_cost: token counts must not be negative';
  end if;
  if p_limits is null then
    raise exception 'iskra_reserve_ai_cost: limits are required';
  end if;
  foreach v_key in array array[
    'calls_per_minute', 'calls_per_hour', 'calls_per_day', 'calls_per_session', 'calls_per_request',
    'max_input_tokens', 'max_output_tokens', 'daily_budget_micro', 'monthly_budget_micro'
  ] loop
    if p_limits->>v_key is null then
      raise exception 'iskra_reserve_ai_cost: limit % is missing', v_key;
    end if;
  end loop;

  -- One reservation at a time per store. Everything below sees a consistent ledger.
  perform pg_advisory_xact_lock(hashtextextended('iskra_ai_cost:' || p_store_domain, 0));

  if exists (
    select 1 from public.ai_cost_ledger
    where store_domain = p_store_domain and call_key = p_call_key
  ) then
    return jsonb_build_object('allowed', false, 'reason', 'duplicate_call_key');
  end if;

  -- Current rate: the latest row whose effective date has started (UTC).
  select r.input_micro_per_mtok, r.output_micro_per_mtok
    into v_in_rate, v_out_rate
  from public.ai_model_rates r
  where r.model = p_model and r.effective_from <= v_today
  order by r.effective_from desc
  limit 1;

  if not found then
    return jsonb_build_object('allowed', false, 'reason', 'rate_missing');
  end if;

  if p_input_tokens > (p_limits->>'max_input_tokens')::integer
     or p_output_tokens > (p_limits->>'max_output_tokens')::integer then
    return jsonb_build_object('allowed', false, 'reason', 'token_limit');
  end if;

  -- Maximum cost, rounded up to whole micro-USD. numeric keeps the arithmetic exact.
  v_max_cost := ceil(
    (p_input_tokens::numeric * v_in_rate + p_output_tokens::numeric * v_out_rate) / 1000000
  )::bigint;

  -- Call counts. Released rows do not count. Minute and hour are rolling; day is the UTC day.
  select count(*) into v_count from public.ai_cost_ledger
  where store_domain = p_store_domain and status <> 'released'
    and created_at > now() - interval '1 minute';
  if v_count >= (p_limits->>'calls_per_minute')::integer then
    return jsonb_build_object('allowed', false, 'reason', 'limit_minute');
  end if;

  select count(*) into v_count from public.ai_cost_ledger
  where store_domain = p_store_domain and status <> 'released'
    and created_at > now() - interval '1 hour';
  if v_count >= (p_limits->>'calls_per_hour')::integer then
    return jsonb_build_object('allowed', false, 'reason', 'limit_hour');
  end if;

  select count(*) into v_count from public.ai_cost_ledger
  where store_domain = p_store_domain and status <> 'released' and period_day = v_today;
  if v_count >= (p_limits->>'calls_per_day')::integer then
    return jsonb_build_object('allowed', false, 'reason', 'limit_day');
  end if;

  -- Session and request limits. A session id is optional (background jobs have none), but a
  -- request id is always required, so every paid call counts against its request.
  if p_session_id is not null then
    select count(*) into v_count from public.ai_cost_ledger
    where store_domain = p_store_domain and status <> 'released' and session_id = p_session_id;
    if v_count >= (p_limits->>'calls_per_session')::integer then
      return jsonb_build_object('allowed', false, 'reason', 'limit_session');
    end if;
  end if;

  select count(*) into v_count from public.ai_cost_ledger
  where store_domain = p_store_domain and status <> 'released' and request_id = p_request_id;
  if v_count >= (p_limits->>'calls_per_request')::integer then
    return jsonb_build_object('allowed', false, 'reason', 'limit_request');
  end if;

  -- Budgets. A settled row counts its actual cost; any other live row counts its reservation.
  select coalesce(sum(case when status = 'settled' then settled_micro_usd else reserved_micro_usd end), 0)
    into v_spend
  from public.ai_cost_ledger
  where store_domain = p_store_domain and status <> 'released' and period_day = v_today;
  if v_spend + v_max_cost > (p_limits->>'daily_budget_micro')::bigint then
    return jsonb_build_object('allowed', false, 'reason', 'budget_daily');
  end if;

  select coalesce(sum(case when status = 'settled' then settled_micro_usd else reserved_micro_usd end), 0)
    into v_spend
  from public.ai_cost_ledger
  where store_domain = p_store_domain and status <> 'released' and period_month = v_month;
  if v_spend + v_max_cost > (p_limits->>'monthly_budget_micro')::bigint then
    return jsonb_build_object('allowed', false, 'reason', 'budget_monthly');
  end if;

  insert into public.ai_cost_ledger (
    store_domain, scope, call_key, request_id, session_id, model, status, reserved_micro_usd
  )
  values (
    p_store_domain, p_scope, p_call_key, p_request_id, p_session_id, p_model, 'reserved', v_max_cost
  )
  returning id into v_id;

  return jsonb_build_object('allowed', true, 'ledger_id', v_id, 'reserved_micro_usd', v_max_cost);
end;
$$;

-- Only the backend may call the reservation. Anonymous and signed-in browser clients cannot.
revoke all on function public.iskra_reserve_ai_cost(
  text, text, text, text, text, text, integer, integer, jsonb
) from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.iskra_reserve_ai_cost(
      text, text, text, text, text, text, integer, integer, jsonb
    ) to service_role;
  end if;
end
$$;
