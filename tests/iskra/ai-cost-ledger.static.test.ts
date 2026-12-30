// Static guard for the step 5 ledger migration. It checks the SQL text only. The behavioural checks
// (counters survive reconnects, anon and authenticated have no access) were run against the local
// pgvector PostgreSQL and are not repeated here.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync(
  new URL("../../supabase/migrations/20261230120000_iskra_ai_cost_ledger.sql", import.meta.url),
  "utf8",
);

describe("AI cost ledger migration (step 5, static)", () => {
  it("stores money as integer micro-USD, never as floats", () => {
    expect(sql).toMatch(/reserved_micro_usd bigint not null check \(reserved_micro_usd >= 0\)/);
    expect(sql).toMatch(/settled_micro_usd bigint/);
    expect(sql).not.toMatch(/numeric|real|double|float/i);
  });

  it("uses UTC periods for day and month", () => {
    expect(sql).toMatch(/period_day date not null default \(\(now\(\) at time zone 'UTC'\)::date\)/);
    expect(sql).toMatch(/period_month date not null default \(date_trunc\('month', now\(\) at time zone 'UTC'\)/);
  });

  it("makes each call key unique per store so retries cannot count twice", () => {
    expect(sql).toMatch(/unique \(store_domain, call_key\)/);
  });

  it("limits status and scope to known values", () => {
    expect(sql).toMatch(/status in \('reserved', 'settled', 'unknown', 'released'\)/);
    expect(sql).toMatch(/scope in \('chat', 'embedding', 'import', 'webhook'\)/);
  });

  it("enables and forces RLS with no policies, and revokes anon and authenticated access", () => {
    expect(sql).toMatch(/alter table public\.ai_cost_ledger enable row level security;/);
    expect(sql).toMatch(/alter table public\.ai_cost_ledger force row level security;/);
    expect(sql).toMatch(
      /revoke all on table public\.ai_cost_ledger from public, anon, authenticated;/,
    );
    expect(sql).not.toMatch(/create policy/i);
  });

  it("grants service_role select, insert and update, but not delete", () => {
    expect(sql).toMatch(/grant select, insert, update on table public\.ai_cost_ledger to service_role;/);
    expect(sql).not.toMatch(/grant[^;]*delete[^;]*ai_cost_ledger/i);
  });
});
