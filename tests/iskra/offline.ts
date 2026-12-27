// Offline guard for ISKRA tests. Any attempt to reach the network fails the test, so the
// fixture catalog is proven to work without Shopify, OpenAI, or Supabase.

import { afterEach, beforeEach, vi } from "vitest";

export function blockNetwork(): void {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: unknown) => {
        throw new Error(`Network call blocked in offline test: ${String(input)}`);
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });
}
