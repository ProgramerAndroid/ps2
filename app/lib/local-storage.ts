// Small wrappers around localStorage for the preferences the storefront keeps in the
// browser (UI language, basic visitor details). Nothing stored here is sent to the server.
// Reads and writes never throw: storage can be unavailable (private mode, blocked storage).

const CHANGE_EVENT = "storefront-storage-change";

export function readItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Writes a value, or removes the key when `value` is null. Subscribers are notified. */
export function writeItem(key: string, value: string | null): void {
  try {
    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  } catch {
    // Unavailable storage: the choice lasts for this page only.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/**
 * Subscribe function for useSyncExternalStore. Fires on changes made in this tab and on
 * changes made in other tabs of the same browser.
 */
export function subscribeItems(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
