// ONE real call to the OpenAI Responses API with OPENAI_MODEL from .env (paid). Skipped unless
// ISKRA_CHAT_LIVE_TEST=1. It passes the AI Cost Guard first: checkPaidCallGate (step 4), then a
// reservation in the local ledger through iskra_reserve_ai_cost (step 6). The key is only sent in the
// Authorization header. Nothing from the request or response is logged, except status and token counts.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { checkPaidCallGate } from "../../app/lib/ai-config";
import { createSupabaseRpc, limitsFromConfig, reserveAiCost, type RpcCall } from "../../app/lib/ai-cost-guard";

const LIVE = process.env.ISKRA_CHAT_LIVE_TEST === "1";
const STORE = "local-step7-test";
const LOCAL_CONTAINER = "iskra-pg-local";

/** Reads KEY=VALUE pairs from .env. Values stay in memory; nothing is logged. */
function readDotEnv(): Record<string, string> {
  const path = resolve(process.cwd(), ".env");
  if (!existsSync(path)) return {};
  const values: Record<string, string> = {};
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (match) values[match[1]] = match[2];
  }
  return values;
}

/**
 * RPC transport for the local test database. It runs the reservation function through psql in the
 * local container, passing values as psql variables so nothing is spliced into the SQL text.
 */
function localLedgerRpc(): RpcCall {
  return async (fnName, body) => {
    if (fnName !== "iskra_reserve_ai_cost") throw new Error("unexpected function");
    const sql =
      "select public.iskra_reserve_ai_cost(:'store', :'scope', :'call_key', :'model', :'request_id'," +
      " :'session_id', :'in_tok'::integer, :'out_tok'::integer, :'limits'::jsonb);";
    const out = execFileSync(
      "docker",
      [
        "exec", "-i", LOCAL_CONTAINER, "psql", "-U", "postgres", "-d", "postgres", "-At",
        "-v", `store=${body.p_store_domain}`,
        "-v", `scope=${body.p_scope}`,
        "-v", `call_key=${body.p_call_key}`,
        "-v", `model=${body.p_model}`,
        "-v", `request_id=${body.p_request_id}`,
        "-v", `session_id=${body.p_session_id ?? ""}`,
        "-v", `in_tok=${body.p_input_tokens}`,
        "-v", `out_tok=${body.p_output_tokens}`,
        "-v", `limits=${JSON.stringify(body.p_limits)}`,
        "-f", "-",
      ],
      { input: sql, encoding: "utf8" },
    );
    return JSON.parse(out.trim());
  };
}

const ENV = readDotEnv();

describe.skipIf(!LIVE)("OpenAI chat model live call (step 6 guard, one call)", () => {
  it("one guarded real call to OPENAI_MODEL returns a response within the .env budget", async () => {
    // 1. Gate: every setting must be valid and the ISKRA flags on. Any block stops the test here.
    const gate = checkPaidCallGate(ENV);
    expect(gate.ok, gate.ok ? "" : `blocked by: ${gate.blockedBy.join(", ")}`).toBe(true);
    if (!gate.ok) return;
    const { config } = gate;
    const limits = limitsFromConfig(config);

    // 2. Reservation in the local ledger for the maximum cost of this call.
    const callKey = `live-chat-${Date.now()}`;
    const inputTokens = 200;
    const outputTokens = config.AI_MAX_OUTPUT_TOKENS;
    const reservation = await reserveAiCost(localLedgerRpc(), limits, {
      storeDomain: STORE,
      scope: "chat",
      callKey,
      model: config.OPENAI_MODEL,
      requestId: `req-${callKey}`,
      sessionId: `sess-${callKey}`,
      inputTokens,
      outputTokens,
    });
    expect(reservation, JSON.stringify(reservation)).toMatchObject({ allowed: true });
    if (!reservation.allowed) return;

    // 3. One paid call. Short fixed prompt, output capped by AI_MAX_OUTPUT_TOKENS, timeout from .env.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.AI_REQUEST_TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          authorization: `Bearer ${ENV.OPENAI_API_KEY}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: config.OPENAI_MODEL,
          input: "Reply with the single word OK.",
          max_output_tokens: outputTokens,
          reasoning: { effort: ENV.OPENAI_REASONING_EFFORT },
        }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    const payload = (await response.json()) as {
      model?: string;
      usage?: { input_tokens?: number; output_tokens?: number };
      error?: { message?: string };
    };
    console.info(
      `[live] chat: model=${payload.model ?? "?"} status=${response.status} ` +
        `input_tokens=${payload.usage?.input_tokens ?? "?"} output_tokens=${payload.usage?.output_tokens ?? "?"} ` +
        `reserved_micro=${reservation.reservedMicroUsd}`,
    );

    expect(response.status, payload.error?.message ?? "").toBe(200);

    // 4. Actual usage must stay within the reservation and the daily budget.
    const inTok = payload.usage?.input_tokens ?? Infinity;
    const outTok = payload.usage?.output_tokens ?? Infinity;
    // Rates for gpt-6-luna, as stored in ai_model_rates (micro-USD per 1M tokens).
    const actualMicro = Math.ceil((inTok * 100_000 + outTok * 500_000) / 1_000_000);
    expect(actualMicro).toBeLessThanOrEqual(reservation.reservedMicroUsd);
    expect(actualMicro).toBeLessThanOrEqual(limits.daily_budget_micro);
  }, 60_000);
});
