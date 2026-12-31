// AI Cost Guard reservation (KURATOR step 6). Before each paid OpenAI call the server reserves the
// maximum cost through the iskra_reserve_ai_cost PostgreSQL function. Any failure (network error,
// timeout, HTTP error, malformed reply, unknown reason) blocks the call. reserveAiCost never throws,
// so a caller cannot accidentally continue after an error. The service key stays in request headers
// and is never placed in the body, a log line or an error message.

import { z } from "zod";

import type { AiConfig } from "./ai-config";

export type CostScope = "chat" | "embedding" | "import" | "webhook";

export type ReserveInput = {
  storeDomain: string;
  scope: CostScope;
  callKey: string;
  model: string;
  requestId: string;
  sessionId: string | null;
  inputTokens: number;
  outputTokens: number;
};

export type CostLimits = {
  calls_per_minute: number;
  calls_per_hour: number;
  calls_per_day: number;
  calls_per_session: number;
  calls_per_request: number;
  max_input_tokens: number;
  max_output_tokens: number;
  daily_budget_micro: number;
  monthly_budget_micro: number;
};

export type ReserveResult =
  | { allowed: true; ledgerId: number; reservedMicroUsd: number }
  | { allowed: false; reason: string };

/** Sends one RPC call and returns the parsed JSON body. Throws on any transport or HTTP failure. */
export type RpcCall = (fnName: string, body: Record<string, unknown>) => Promise<unknown>;

const DENY_REASONS = [
  "duplicate_call_key",
  "rate_missing",
  "token_limit",
  "limit_minute",
  "limit_hour",
  "limit_day",
  "limit_session",
  "limit_request",
  "budget_daily",
  "budget_monthly",
] as const;

const ReplySchema = z.union([
  z.object({
    allowed: z.literal(true),
    ledger_id: z.number().int().positive(),
    reserved_micro_usd: z.number().int().nonnegative(),
  }),
  z.object({
    allowed: z.literal(false),
    reason: z.enum(DENY_REASONS),
  }),
]);

/** Maps the validated AI config (step 4) to the limits object the SQL function reads. */
export function limitsFromConfig(config: AiConfig): CostLimits {
  return {
    calls_per_minute: config.AI_MAX_CALLS_PER_MINUTE,
    calls_per_hour: config.AI_MAX_CALLS_PER_HOUR,
    calls_per_day: config.AI_MAX_CALLS_PER_DAY,
    calls_per_session: config.AI_MAX_CALLS_PER_SESSION,
    calls_per_request: config.AI_MAX_CALLS_PER_REQUEST,
    max_input_tokens: config.AI_MAX_INPUT_TOKENS,
    max_output_tokens: config.AI_MAX_OUTPUT_TOKENS,
    daily_budget_micro: config.AI_DAILY_BUDGET_USD,
    monthly_budget_micro: config.AI_MONTHLY_BUDGET_USD,
  };
}

/**
 * Reserves the maximum cost of one paid call. Returns allowed only when the database confirms a
 * reservation. Every other outcome is a block with a short reason code.
 */
export async function reserveAiCost(
  rpc: RpcCall,
  limits: CostLimits,
  input: ReserveInput,
): Promise<ReserveResult> {
  let raw: unknown;
  try {
    raw = await rpc("iskra_reserve_ai_cost", {
      p_store_domain: input.storeDomain,
      p_scope: input.scope,
      p_call_key: input.callKey,
      p_model: input.model,
      p_request_id: input.requestId,
      p_session_id: input.sessionId,
      p_input_tokens: input.inputTokens,
      p_output_tokens: input.outputTokens,
      p_limits: limits,
    });
  } catch {
    return { allowed: false, reason: "database_error" };
  }

  const parsed = ReplySchema.safeParse(raw);
  if (!parsed.success) return { allowed: false, reason: "invalid_response" };

  const reply = parsed.data;
  if (reply.allowed) {
    return { allowed: true, ledgerId: reply.ledger_id, reservedMicroUsd: reply.reserved_micro_usd };
  }
  return { allowed: false, reason: reply.reason };
}

/**
 * PostgREST RPC over fetch, as used on Oxygen. The service key goes only in the apikey and
 * Authorization headers. A timeout aborts the request and rejects, which reserveAiCost turns into a
 * block.
 */
export function createSupabaseRpc(options: {
  url: string;
  serviceKey: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): RpcCall {
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 5000;
  const base = options.url.replace(/\/+$/, "");

  return async (fnName, body) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(`${base}/rest/v1/rpc/${fnName}`, {
        method: "POST",
        headers: {
          apikey: options.serviceKey,
          authorization: `Bearer ${options.serviceKey}`,
          "content-type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`rpc ${fnName} failed with HTTP ${response.status}`);
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  };
}
