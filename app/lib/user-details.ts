// Basic visitor details (name and email) kept in this browser only. There is no sign-in on
// this storefront, so these are never sent to the store.

import { useMemo, useSyncExternalStore } from "react";

import { readItem, subscribeItems, writeItem } from "~/lib/local-storage";

export const USER_DETAILS_STORAGE_KEY = "paris-iskra-user";

export type UserDetails = {
  name: string;
  email: string;
};

/** Parses the stored JSON. Returns null for missing or malformed data. */
export function parseUserDetails(raw: string | null): UserDetails | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return null;
    const { name, email } = value as Record<string, unknown>;
    if (typeof name !== "string" || typeof email !== "string") return null;
    return { name, email };
  } catch {
    return null;
  }
}

/** Saves the details, or clears them when `details` is null. */
export function saveUserDetails(details: UserDetails | null): void {
  writeItem(
    USER_DETAILS_STORAGE_KEY,
    details ? JSON.stringify(details) : null,
  );
}

/**
 * The saved details, or null when none are saved. The server render has no browser
 * storage, so it always gets null; the client fills in the value after hydration.
 */
export function useUserDetails(): UserDetails | null {
  // Subscribe to the raw string: it is stable between renders, so the snapshot doesn't
  // change identity on every read.
  const raw = useSyncExternalStore(
    subscribeItems,
    () => readItem(USER_DETAILS_STORAGE_KEY),
    () => null,
  );
  return useMemo(() => parseUserDetails(raw), [raw]);
}
