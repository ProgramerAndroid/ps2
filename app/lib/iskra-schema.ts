// Zod validation for ISKRA curator requests. Runs on the server before any service call.
// Budgets are integers in the smallest currency unit (grosze for PLN), per step 20.
// Product IDs are Shopify Product GIDs, or a fixture alias A–H that the handler resolves (step 9).

import { z } from "zod";

/** Maximum length of the free-text message, in characters. */
export const ISKRA_MAX_QUERY_LENGTH = 500;

const SHOPIFY_PRODUCT_GID = /^gid:\/\/shopify\/Product\/\d+$/;
/** Fixture alias for the test catalog (tests/iskra/catalog.fixture.ts). */
const FIXTURE_ALIAS = /^[A-H]$/;

/** True for a fixture alias (A–H). Only the test catalog may use these; see the handler option. */
export function isFixtureAlias(productId: string): boolean {
  return FIXTURE_ALIAS.test(productId);
}

const productIdSchema = z
  .string()
  .trim()
  .refine((value) => SHOPIFY_PRODUCT_GID.test(value) || FIXTURE_ALIAS.test(value), {
    message: "productId must be a Shopify Product GID or fixture alias A–H",
  });

const filtersSchema = z.strictObject({
  maxTotalMinor: z.number().int().nonnegative().optional(),
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/, "currency must be a 3-letter ISO code")
    .optional(),
});

/**
 * Whole request. Cross-field rules are in superRefine:
 * - global requests take no productId; product requests require one
 * - chat requires non-empty message text; inspire may omit it
 * - a budget needs a currency, so amounts are never compared across currencies
 */
export const iskraRequestSchema = z
  .strictObject({
    context: z.enum(["global", "product"]),
    action: z.enum(["inspire", "chat"]),
    productId: productIdSchema.nullable().optional(),
    message: z.string().max(ISKRA_MAX_QUERY_LENGTH, `message must be at most ${ISKRA_MAX_QUERY_LENGTH} characters`).nullable().optional(),
    filters: filtersSchema.optional(),
    locale: z.enum(["en", "pl"]).optional(),
  })
  .superRefine((request, ctx) => {
    if (request.context === "global" && request.productId) {
      ctx.addIssue({ code: "custom", path: ["productId"], message: "global requests must not include productId" });
    }
    if (request.context === "product" && !request.productId) {
      ctx.addIssue({ code: "custom", path: ["productId"], message: "product requests require productId" });
    }
    if (request.action === "chat" && !request.message?.trim()) {
      ctx.addIssue({ code: "custom", path: ["message"], message: "chat requires message text" });
    }
    if (request.filters?.maxTotalMinor !== undefined && !request.filters.currency) {
      ctx.addIssue({ code: "custom", path: ["filters", "currency"], message: "a budget requires a currency" });
    }
  });

export type IskraRequestInput = z.infer<typeof iskraRequestSchema>;

export type ParseIskraRequestResult =
  | { success: true; data: IskraRequestInput }
  | { success: false; issues: string[] };

/** Validates untrusted input (e.g. parsed JSON body). Never throws. */
export function parseIskraRequest(input: unknown): ParseIskraRequestResult {
  const result = iskraRequestSchema.safeParse(input);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return {
    success: false,
    issues: result.error.issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`),
  };
}
