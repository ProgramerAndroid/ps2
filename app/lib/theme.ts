// Day / night display mode. The choice is stored in localStorage and applied as
// `data-theme="dark"` on <html>; the colour overrides live in app/tokens.css.

export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "paris-iskra-theme";

/**
 * Runs inline in <head> before first paint, so a returning visitor in night mode never
 * sees the day colours flash.
 */
export const THEME_INIT_SCRIPT = `(function(){try{if(localStorage.getItem("${THEME_STORAGE_KEY}")==="dark"){document.documentElement.setAttribute("data-theme","dark");}}catch(e){}})();`;

export function readTheme(): Theme {
  return document.documentElement.getAttribute("data-theme") === "dark"
    ? "dark"
    : "light";
}

export function applyTheme(theme: Theme): void {
  if (theme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage can be unavailable (private mode); the choice then lasts for this page only.
  }
}
