// Zod validation for ISKRA curator requests. Runs on the server before any service call.
// Budgets are integers in the smallest currency unit (grosze for PLN), per step 20.

import { z } from "zod";

/** Maximum length of the free-text query, in characters. */
export const ISKRA_MAX_QUERY_LENGTH = 500;

/** Shopify product GID, e.g. gid://shopify/Product/1001. */
const productIdSchema = z
  .string()
  .regex(/^gid:\/\/shopify\/Product\/\d+$/, "productId must be a Shopify Product GID");

const baseSchema = z.object({
  locale: z.enum(["en", "pl"]),
  query: z.string().trim().max(ISKRA_MAX_QUERY_LENGTH).optional(),
  /** Budget in minor units (e.g. 80000 = PLN 800). */
  budget: z.number().int().nonnegative().optional(),
});

const exploreSchema = baseSchema.extend({
  mode: z.literal("explore"),
  productId: productIdSchema.optional(),
});

const productModeSchema = baseSchema.extend({
  mode: z.enum(["similar", "complementary"]),
  productId: productIdSchema,
});

export const iskraRequestSchema = z.union([exploreSchema, productModeSchema]);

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
