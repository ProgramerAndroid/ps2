// Mocked tests for the step 6 reservation client. The atomic behaviour (concurrent calls cannot exceed
// the budget) was checked against the local PostgreSQL function, not here.

import { describe, expect, it, vi } from "vitest";

import { AiConfigSchema } from "../../app/lib/ai-config";
import {
  createSupabaseRpc,
  limitsFromConfig,
  reserveAiCost,
  type CostLimits,
  type ReserveInput,
} from "../../app/lib/ai-cost-guard";

const limits: CostLimits = {
  calls_per_minute: 10,
  calls_per_hour: 50,
  calls_per_day: 200,
  calls_per_session: 20,
  calls_per_request: 3,
  max_input_tokens: 6000,
  max_output_tokens: 800,
  daily_budget_micro: 500_000,
  monthly_budget_micro: 4_000_000,
};

const input: ReserveInput = {
  storeDomain: "shop.example",
  scope: "chat",
  callKey: "call-1",
  model: "gpt-5-nano",
  requestId: "req-1",
  sessionId: "sess-1",
  inputTokens: 1000,
  outputTokens: 800,
};

const SERVICE_KEY = "service-role-test-value-0123456789";

describe("reserveAiCost (step 6)", () => {
  it("passes the input to the RPC with the parameter names of the SQL function", async () => {
    const rpc = vi.fn().mockResolvedValue({ allowed: true, ledger_id: 7, reserved_micro_usd: 370 });

    await reserveAiCost(rpc, limits, input);

    expect(rpc).toHaveBeenCalledWith("iskra_reserve_ai_cost", {
      p_store_domain: "shop.example",
      p_scope: "chat",
      p_call_key: "call-1",
      p_model: "gpt-5-nano",
      p_request_id: "req-1",
      p_session_id: "sess-1",
      p_input_tokens: 1000,
      p_output_tokens: 800,
      p_limits: limits,
    });
  });

  it("allows the call only when the database confirms a reservation", async () => {
    const rpc = vi.fn().mockResolvedValue({ allowed: true, ledger_id: 7, reserved_micro_usd: 370 });
    await expect(reserveAiCost(rpc, limits, input)).resolves.toEqual({
      allowed: true,
      ledgerId: 7,
      reservedMicroUsd: 370,
    });
  });

  it("returns the database denial reason unchanged", async () => {
    const rpc = vi.fn().mockResolvedValue({ allowed: false, reason: "budget_daily" });
    await expect(reserveAiCost(rpc, limits, input)).resolves.toEqual({
      allowed: false,
      reason: "budget_daily",
    });
  });

  it("blocks when the database is unreachable or raises an error", async () => {
    const rpc = vi.fn().mockRejectedValue(new Error("connection refused"));
    await expect(reserveAiCost(rpc, limits, input)).resolves.toEqual({
      allowed: false,
      reason: "database_error",
    });
  });

  it("blocks when the database reports a missing rate", async () => {
    const rpc = vi.fn().mockResolvedValue({ allowed: false, reason: "rate_missing" });
    await expect(reserveAiCost(rpc, limits, input)).resolves.toEqual({
      allowed: false,
      reason: "rate_missing",
    });
  });

  it("blocks an unknown or malformed reply", async () => {
    const unknownReason = vi.fn().mockResolvedValue({ allowed: false, reason: "made_up" });
    await expect(reserveAiCost(unknownReason, limits, input)).resolves.toEqual({
      allowed: false,
      reason: "invalid_response",
    });

    const noLedgerId = vi.fn().mockResolvedValue({ allowed: true, reserved_micro_usd: 1 });
    await expect(reserveAiCost(noLedgerId, limits, input)).resolves.toEqual({
      allowed: false,
      reason: "invalid_response",
    });

    const notJson = vi.fn().mockResolvedValue("<html>error</html>");
    await expect(reserveAiCost(notJson, limits, input)).resolves.toEqual({
      allowed: false,
      reason: "invalid_response",
    });
  });
});

describe("createSupabaseRpc", () => {
  it("posts to the RPC endpoint with the service key only in headers", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ allowed: false, reason: "limit_minute" }), { status: 200 }),
    );
    const rpc = createSupabaseRpc({
      url: "https://project.supabase.co/",
      serviceKey: SERVICE_KEY,
      fetchImpl,
    });

    const result = await reserveAiCost(rpc, limits, input);

    expect(result).toEqual({ allowed: false, reason: "limit_minute" });
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://project.supabase.co/rest/v1/rpc/iskra_reserve_ai_cost");
    expect(init.method).toBe("POST");
    const headers = init.headers as Record<string, string>;
    expect(headers.apikey).toBe(SERVICE_KEY);
    expect(headers.authorization).toBe(`Bearer ${SERVICE_KEY}`);
    expect(String(init.body)).not.toContain(SERVICE_KEY);
  });

  it("blocks on an HTTP error without exposing the response body", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response("secret detail", { status: 500 }));
    const rpc = createSupabaseRpc({ url: "https://p.supabase.co", serviceKey: SERVICE_KEY, fetchImpl });

    const result = await reserveAiCost(rpc, limits, input);

    expect(result).toEqual({ allowed: false, reason: "database_error" });
    expect(JSON.stringify(result)).not.toContain("secret detail");
  });

  it("blocks when the database does not answer within the timeout", async () => {
    const fetchImpl = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        }),
    );
    const rpc = createSupabaseRpc({
      url: "https://p.supabase.co",
      serviceKey: SERVICE_KEY,
      fetchImpl: fetchImpl as unknown as typeof fetch,
      timeoutMs: 10,
    });

    await expect(reserveAiCost(rpc, limits, input)).resolves.toEqual({
      allowed: false,
      reason: "database_error",
    });
  });
});

describe("limitsFromConfig", () => {
  it("maps the validated AI settings, with budgets already in micro-USD", () => {
    const config = AiConfigSchema.parse({
      OPENAI_API_KEY: "sk-test-0123456789abcdefghijkl",
      OPENAI_MODEL: "gpt-5-nano",
      OPENAI_EMBEDDING_MODEL: "text-embedding-3-small",
      OPENAI_EMBEDDING_DIMENSIONS: "1536",
      AI_ENABLED: "true",
      AI_MAX_CALLS_PER_MINUTE: "10",
      AI_MAX_CALLS_PER_HOUR: "50",
      AI_MAX_CALLS_PER_DAY: "200",
      AI_MAX_CALLS_PER_SESSION: "20",
      AI_MAX_CALLS_PER_REQUEST: "3",
      AI_MAX_INPUT_TOKENS: "6000",
      AI_MAX_OUTPUT_TOKENS: "800",
      AI_MAX_MESSAGE_LENGTH: "500",
      AI_DAILY_BUDGET_USD: "0.50",
      AI_MONTHLY_BUDGET_USD: "4.00",
      AI_REQUEST_TIMEOUT_MS: "20000",
      AI_MAX_RETRIES: "1",
    });

    expect(limitsFromConfig(config)).toEqual({
      calls_per_minute: 10,
      calls_per_hour: 50,
      calls_per_day: 200,
      calls_per_session: 20,
      calls_per_request: 3,
      max_input_tokens: 6000,
      max_output_tokens: 800,
      daily_budget_micro: 500_000,
      monthly_budget_micro: 4_000_000,
    });
  });
});
