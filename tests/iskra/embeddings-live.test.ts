// Step 20 live test: ONE real call to the OpenAI Embeddings API (paid). Skipped unless ISKRA_LIVE_TEST=1.
// Reads its settings from .env and enforces the AI Cost Guard there: AI_ENABLED, AI_MAX_INPUT_TOKENS,
// AI_DAILY_BUDGET_USD. The key is never printed or logged.

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { embedTexts } from "../../app/lib/iskra-embeddings";
import { ISKRA_EMBEDDING_DIMENSIONS, ISKRA_EMBEDDING_MODEL } from "../../app/lib/iskra-index-version";
import { buildIskraText } from "../../app/lib/iskra-text";

const LIVE = process.env.ISKRA_LIVE_TEST === "1";

/** text-embedding-3-small list price, USD per 1M input tokens (OpenAI model page, checked 2026-12-30). */
const PRICE_PER_MILLION_TOKENS_USD = 0.02;

/** Reads KEY=VALUE pairs from .env. Values are returned to the caller only; nothing is logged. */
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

const ENV = readDotEnv();

describe.skipIf(!LIVE)("OpenAI Embeddings live call (step 20)", () => {
  it("one real call returns one 1536-dimension vector, within the .env cost guard", async () => {
    // AI Cost Guard checks from .env. Any failure here stops the test before the paid call.
    expect(ENV.AI_ENABLED, "AI_ENABLED must be true in .env").toBe("true");
    expect(ENV.OPENAI_EMBEDDING_MODEL).toBe(ISKRA_EMBEDDING_MODEL);
    expect(Number(ENV.OPENAI_EMBEDDING_DIMENSIONS)).toBe(ISKRA_EMBEDDING_DIMENSIONS);
    const apiKey = ENV.OPENAI_API_KEY;
    expect(apiKey, "OPENAI_API_KEY must be set in .env").toBeTruthy();
    const maxInputTokens = Number(ENV.AI_MAX_INPUT_TOKENS);
    const dailyBudgetUsd = Number(ENV.AI_DAILY_BUDGET_USD);
    expect(Number.isFinite(dailyBudgetUsd) && dailyBudgetUsd > 0, "AI_DAILY_BUDGET_USD must be a positive number").toBe(true);

    // Fixture product A (test data in KURATOR.md). Built with the same text builder the app uses.
    const text = buildIskraText({
      title: "A Art Deco brass lamp",
      category: "Lighting",
      style: "Art Deco",
      materials: ["brass"],
    });

    const result = await embedTexts([text], { apiKey: apiKey!, maxInputTokens, timeoutMs: 20_000 });
    expect(result.ok, result.ok ? "" : `${result.error.kind}: ${result.error.message}`).toBe(true);
    if (!result.ok) return;

    // Cost guard after the call: the actual token usage must fit the daily budget.
    const costUsd = (result.totalTokens * PRICE_PER_MILLION_TOKENS_USD) / 1_000_000;
    expect(costUsd).toBeLessThanOrEqual(dailyBudgetUsd);

    expect(result.vectors).toHaveLength(1);
    expect(result.vectors[0]).toHaveLength(ISKRA_EMBEDDING_DIMENSIONS);
    expect(result.vectors[0].every((n) => Number.isFinite(n))).toBe(true);
    console.info(
      `[live] embeddings: model=${ISKRA_EMBEDDING_MODEL} dims=${result.vectors[0].length} tokens=${result.totalTokens} estUSD=${costUsd.toExponential(2)}`,
    );
  }, 30_000);
});
