// AI Cost Guard configuration (KURATOR step 4). Validates the OpenAI and AI_* settings with Zod and
// reuses the ISKRA feature flags. A paid call is allowed only when every check passes. Errors name
// the setting that failed, never its value, so secrets cannot leak through a message.

import { z } from "zod";

import { readIskraFlags, type IskraEnvValues, type IskraFlags } from "./iskra-config";
import { ISKRA_EMBEDDING_DIMENSIONS, ISKRA_EMBEDDING_MODEL } from "./iskra-index-version";

export type RawAiEnv = Record<string, string | undefined>;

/** Whole-number string in [min, max]. */
function intIn(min: number, max: number) {
  return z
    .string()
    .trim()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().min(min).max(max));
}

/**
 * USD amount as a decimal string, converted exactly to integer micro-USD (1 USD = 1,000,000). Floats
 * are never used for money. Up to 6 decimal places.
 */
const usdMicro = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,6})?$/)
  .transform((text) => {
    const [whole, fraction = ""] = text.split(".");
    return Number(whole) * 1_000_000 + Number(fraction.padEnd(6, "0"));
  })
  .pipe(z.number().int().positive());

const boolFlag = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.enum(["true", "false"]))
  .transform((value) => value === "true");

export const AiConfigSchema = z
  .object({
    OPENAI_API_KEY: z.string().trim().regex(/^sk-[A-Za-z0-9_-]{20,}$/),
    OPENAI_MODEL: z.string().trim().min(1).max(100),
    OPENAI_EMBEDDING_MODEL: z.literal(ISKRA_EMBEDDING_MODEL),
    OPENAI_EMBEDDING_DIMENSIONS: z
      .string()
      .trim()
      .regex(/^\d+$/)
      .transform(Number)
      .pipe(z.literal(ISKRA_EMBEDDING_DIMENSIONS)),
    AI_ENABLED: boolFlag,
    AI_MAX_CALLS_PER_MINUTE: intIn(1, 1000),
    AI_MAX_CALLS_PER_HOUR: intIn(1, 10_000),
    AI_MAX_CALLS_PER_DAY: intIn(1, 100_000),
    AI_MAX_CALLS_PER_SESSION: intIn(1, 1000),
    AI_MAX_CALLS_PER_REQUEST: intIn(1, 20),
    AI_MAX_INPUT_TOKENS: intIn(1, 128_000),
    AI_MAX_OUTPUT_TOKENS: intIn(1, 16_000),
    AI_MAX_MESSAGE_LENGTH: intIn(1, 5000),
    AI_DAILY_BUDGET_USD: usdMicro,
    AI_MONTHLY_BUDGET_USD: usdMicro,
    AI_REQUEST_TIMEOUT_MS: intIn(1000, 60_000),
    AI_MAX_RETRIES: intIn(0, 3),
  })
  .superRefine((config, ctx) => {
    const ordered: [keyof typeof config, keyof typeof config][] = [
      ["AI_MAX_CALLS_PER_MINUTE", "AI_MAX_CALLS_PER_HOUR"],
      ["AI_MAX_CALLS_PER_HOUR", "AI_MAX_CALLS_PER_DAY"],
      ["AI_MAX_CALLS_PER_REQUEST", "AI_MAX_CALLS_PER_SESSION"],
      ["AI_DAILY_BUDGET_USD", "AI_MONTHLY_BUDGET_USD"],
    ];
    for (const [smaller, larger] of ordered) {
      if ((config[smaller] as number) > (config[larger] as number)) {
        ctx.addIssue({ code: "custom", path: [smaller], message: `must not exceed ${larger}` });
      }
    }
  });

export type AiConfig = z.infer<typeof AiConfigSchema>;

export type PaidCallGate =
  | { ok: true; config: AiConfig; flags: IskraFlags }
  | { ok: false; blockedBy: string[] };

/**
 * Decides whether a paid OpenAI call may run. Blocked when any setting is missing or invalid, when
 * AI_ENABLED is false, or when the ISKRA master switch or AI flag is off (both default to off).
 * Makes no service calls.
 */
export function checkPaidCallGate(env: RawAiEnv): PaidCallGate {
  const parsed = AiConfigSchema.safeParse(env);
  const blockedBy: string[] = [];

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const name = issue.path.length > 0 ? issue.path.join(".") : "config";
      if (!blockedBy.includes(name)) blockedBy.push(name);
    }
  }

  const flags = readIskraFlags(env as IskraEnvValues);
  if (!flags.aiEnabled) blockedBy.push("ISKRA_ENABLED+ISKRA_AI_ENABLED");

  if (parsed.success && !parsed.data.AI_ENABLED) blockedBy.push("AI_ENABLED");

  if (blockedBy.length > 0 || !parsed.success) return { ok: false, blockedBy };
  return { ok: true, config: parsed.data, flags };
}
