// ISKRA feature flags, read from the Worker env on the server. Every flag defaults to off.
// Only "true" or "1" (case-insensitive, trimmed) turn a flag on; anything else is off.

import type { Env } from "./env";

export type IskraEnvValues = Partial<
  Pick<Env, "ISKRA_ENABLED" | "ISKRA_VECTOR_ENABLED" | "ISKRA_AI_ENABLED" | "ISKRA_TEST_CATALOG">
>;

export type IskraFlags = {
  enabled: boolean;
  /** True only when ISKRA_ENABLED and ISKRA_VECTOR_ENABLED are both on. */
  vectorEnabled: boolean;
  /** True only when ISKRA_ENABLED and ISKRA_AI_ENABLED are both on. */
  aiEnabled: boolean;
};

const ON_VALUES = new Set(["1", "true"]);

function isOn(value: string | undefined): boolean {
  return value !== undefined && ON_VALUES.has(value.trim().toLowerCase());
}

/**
 * Fixture aliases (A–H) are accepted only when ISKRA_TEST_CATALOG is on. Off by default, so a live
 * request with "A" is rejected instead of reaching Shopify with a non-GID.
 */
export function readFixtureAliasesAllowed(env: IskraEnvValues | null | undefined): boolean {
  return isOn(env?.ISKRA_TEST_CATALOG);
}

/**
 * Reads the ISKRA flags. Vector and AI are gated by the master switch, so they stay off
 * unless ISKRA_ENABLED is on. Pure: makes no service calls.
 */
export function readIskraFlags(env: IskraEnvValues | null | undefined): IskraFlags {
  const enabled = isOn(env?.ISKRA_ENABLED);
  return {
    enabled,
    vectorEnabled: enabled && isOn(env?.ISKRA_VECTOR_ENABLED),
    aiEnabled: enabled && isOn(env?.ISKRA_AI_ENABLED),
  };
}
