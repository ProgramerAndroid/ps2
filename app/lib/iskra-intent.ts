// Server-side intent derivation (step 8). The client never sends an intent: it is computed from
// context, action, productId, and message. Pure: no service calls.

import type { IskraIntent, IskraRequest } from "~/lib/iskra-types";

export type DeriveIntentResult =
  | { ok: true; intent: IskraIntent; productId: string | null }
  | { ok: false; reason: string };

/** Explicit requests for similar items, in English and Polish. Only these switch a product chat to "similar". */
const EXPLICIT_SIMILAR = /\b(similar|like this|more like this|podobn\w*|jak ten|jak ta|jak to)\b/i;

export function deriveIntent(request: IskraRequest): DeriveIntentResult {
  if (request.context === "global") {
    if (request.productId) {
      return { ok: false, reason: "global requests must not include productId" };
    }
    // Global inspire and global chat both use explore, with no product ID.
    return { ok: true, intent: "explore", productId: null };
  }

  if (!request.productId) {
    return { ok: false, reason: "product requests require productId" };
  }

  if (request.action === "chat" && request.message && EXPLICIT_SIMILAR.test(request.message)) {
    return { ok: true, intent: "similar", productId: request.productId };
  }

  // Product inspire, and product chat without an explicit similarity request, ask for complementary items.
  return { ok: true, intent: "complementary", productId: request.productId };
}
