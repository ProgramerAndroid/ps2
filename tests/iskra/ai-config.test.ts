// Step 4 local tests: AI Cost Guard config validation. No network calls.
// Missing or invalid configuration must block paid calls, and errors must not contain values.

import { describe, expect, it } from "vitest";

import { checkPaidCallGate, type RawAiEnv } from "../../app/lib/ai-config";

const SECRET = "sk-proj-testSecretValueForConfigTests123456";

/** A complete, valid set (same shape as .env, plus the ISKRA flags switched on). */
const VALID: RawAiEnv = {
  OPENAI_API_KEY: SECRET,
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
  ISKRA_ENABLED: "true",
  ISKRA_AI_ENABLED: "true",
};

describe("checkPaidCallGate (step 4)", () => {
  it("a complete, valid configuration allows paid calls", () => {
    const result = checkPaidCallGate(VALID);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.config.AI_DAILY_BUDGET_USD).toBe(500_000);
    expect(result.config.AI_MONTHLY_BUDGET_USD).toBe(4_000_000);
    expect(result.config.AI_MAX_CALLS_PER_DAY).toBe(200);
    expect(result.config.AI_MAX_RETRIES).toBe(1);
    expect(result.flags.aiEnabled).toBe(true);
  });

  it.each(Object.keys(VALID))("removing %s blocks paid calls", (key) => {
    const env: RawAiEnv = { ...VALID };
    delete env[key];
    const result = checkPaidCallGate(env);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.blockedBy.length).toBeGreaterThan(0);
  });

  it("a missing AI_REQUEST_TIMEOUT_MS or AI_MAX_RETRIES is named in the block", () => {
    const { AI_REQUEST_TIMEOUT_MS: _t, AI_MAX_RETRIES: _r, ...rest } = VALID;
    const result = checkPaidCallGate(rest);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.blockedBy).toEqual(expect.arrayContaining(["AI_REQUEST_TIMEOUT_MS", "AI_MAX_RETRIES"]));
  });

  it.each<[string, string]>([
    ["OPENAI_EMBEDDING_DIMENSIONS", "1024"],
    ["OPENAI_EMBEDDING_MODEL", "text-embedding-3-large"],
    ["AI_DAILY_BUDGET_USD", "0.5x"],
    ["AI_DAILY_BUDGET_USD", "0"],
    ["AI_MONTHLY_BUDGET_USD", "0.1234567"],
    ["AI_MAX_RETRIES", "4"],
    ["AI_REQUEST_TIMEOUT_MS", "0"],
    ["AI_MAX_CALLS_PER_MINUTE", "-1"],
    ["AI_MAX_CALLS_PER_MINUTE", "1.5"],
    ["AI_ENABLED", "yes"],
    ["OPENAI_API_KEY", "not-a-key"],
  ])("an invalid %s (%s) blocks paid calls", (key, value) => {
    const result = checkPaidCallGate({ ...VALID, [key]: value });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.blockedBy).toContain(key);
  });

  it("a daily budget above the monthly budget is blocked", () => {
    const result = checkPaidCallGate({ ...VALID, AI_DAILY_BUDGET_USD: "5.00", AI_MONTHLY_BUDGET_USD: "4.00" });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.blockedBy).toContain("AI_DAILY_BUDGET_USD");
  });

  it("per-minute limit above the per-hour limit is blocked", () => {
    const result = checkPaidCallGate({ ...VALID, AI_MAX_CALLS_PER_MINUTE: "60", AI_MAX_CALLS_PER_HOUR: "50" });
    expect(result.ok).toBe(false);
  });

  it("AI_ENABLED=false blocks paid calls even with valid settings", () => {
    const result = checkPaidCallGate({ ...VALID, AI_ENABLED: "false" });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.blockedBy).toEqual(["AI_ENABLED"]);
  });

  it("the ISKRA flags default to off, so a missing ISKRA_AI_ENABLED blocks paid calls", () => {
    const { ISKRA_AI_ENABLED: _a, ...rest } = VALID;
    const result = checkPaidCallGate(rest);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.blockedBy).toContain("ISKRA_ENABLED+ISKRA_AI_ENABLED");
  });

  it("the ISKRA master switch off blocks paid calls", () => {
    const result = checkPaidCallGate({ ...VALID, ISKRA_ENABLED: "false" });
    expect(result.ok).toBe(false);
  });

  it("blocked results never contain the API key or any setting value", () => {
    const result = checkPaidCallGate({ ...VALID, AI_DAILY_BUDGET_USD: "0.5x", OPENAI_API_KEY: "sk-bad" });
    expect(result.ok).toBe(false);
    const text = JSON.stringify(result);
    expect(text).not.toContain("sk-bad");
    expect(text).not.toContain(SECRET);
    expect(text).not.toContain("0.5x");
  });
});
