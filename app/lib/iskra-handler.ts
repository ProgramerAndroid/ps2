// Request handling for POST /api/iskra (step 9). Pure: takes parsed JSON and returns a status and body.
// Shopify data is not connected yet (steps 10–13), so every valid request returns "fallback" with
// no products and makes no service calls.

import { isFixtureAlias, parseIskraRequest } from "./iskra-schema";
import { deriveIntent } from "./iskra-intent";
import type { IskraRequest, IskraResponse } from "./iskra-types";

export type IskraHandlerResult = {
  status: number;
  body: IskraResponse | { error: "invalid_request"; issues: string[] };
};

export type IskraHandlerOptions = {
  /** True only when the test catalog is enabled (see readFixtureAliasesAllowed). */
  allowFixtureAliases?: boolean;
};

export function handleIskraInput(input: unknown, options: IskraHandlerOptions = {}): IskraHandlerResult {
  const parsed = parseIskraRequest(input);
  if (!parsed.success) {
    return { status: 400, body: { error: "invalid_request", issues: parsed.issues } };
  }

  const data = parsed.data;
  if (data.productId && isFixtureAlias(data.productId) && !options.allowFixtureAliases) {
    return {
      status: 400,
      body: { error: "invalid_request", issues: ["productId must be a Shopify Product GID"] },
    };
  }
  const request: IskraRequest = {
    context: data.context,
    action: data.action,
    productId: data.productId ?? null,
    message: data.message ?? null,
    filters: data.filters,
    locale: data.locale,
  };

  const intent = deriveIntent(request);
  if (!intent.ok) {
    return { status: 400, body: { error: "invalid_request", issues: [intent.reason] } };
  }

  return {
    status: 200,
    body: { status: "fallback", intent: intent.intent, products: [] },
  };
}
