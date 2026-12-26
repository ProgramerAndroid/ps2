import { useEffect, useState } from "react";
import { Link } from "react-router";

import {
  closeMobileNavDrawer,
  MOBILE_NAV_DRAWER_ID,
  openDialogFallback,
} from "~/lib/cart-drawer";
import { useTranslator } from "~/lib/i18n";
import { applyTheme, readTheme, type Theme } from "~/lib/theme";

export function MobileNav() {
  const { t } = useTranslator();
  const [theme, setTheme] = useState<Theme>("light");

  // The stored choice is applied before paint; read it back once mounted.
  useEffect(() => {
    setTheme(readTheme());
  }, []);

  const toggleTheme = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    setTheme(next);
  };

  return (
    <dialog
      id={MOBILE_NAV_DRAWER_ID}
      className="drawer-left menu-drawer bg-surface text-on-surface"
      aria-label={t("header.mobileNav")}
      data-testid="mobile-nav"
      closedby="any"
    >
      <div className="flex h-full flex-col">
        <div className="min-h-touch-target relative flex shrink-0 items-center border-b border-black px-4 py-1">
          <button
            type="button"
            commandfor={MOBILE_NAV_DRAWER_ID}
            command="close"
            className="button-icon focus-visible:outline-accent -me-3 ms-auto inline-flex h-11 w-11 cursor-pointer md:-me-[17px] md:h-14 md:w-14 items-center justify-center rounded font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-[color,background-color,border-color,transform] motion-safe:active:scale-[0.97]"
            aria-label={t("common.close")}
            onClick={() => closeMobileNavDrawer()}
          >
            {/* Phones: the hamburger icon, turned 90° while the menu is open (see .menu-trigger-icon). */}
            <img
              src="/icons/icon-menu.svg"
              alt=""
              className="menu-trigger-icon size-5 max-md:block md:hidden"
              aria-hidden="true"
            />
            {/* Desktop keeps the × icon. */}
            <img
              src="/icons/icon-x.svg"
              alt=""
              className="size-7 max-md:hidden"
              aria-hidden="true"
            />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <nav aria-label={t("header.mobileNav")}>
            <ul role="list" className="flex flex-col divide-y divide-black">
              {[
                { to: "/collections", label: t("nav.collections") },
                { to: "/about", label: t("nav.ourStory") },
              ].map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="min-h-touch-target text-on-surface flex items-center justify-between rounded-sm text-xl font-normal no-underline hover:opacity-70 motion-safe:transition-opacity"
                    onClick={() => closeMobileNavDrawer()}
                  >
                    <span>{item.label}</span>
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-5 shrink-0"
                      aria-hidden="true"
                    >
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </Link>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-pressed={theme === "dark"}
                  className="min-h-touch-target text-on-surface flex w-full cursor-pointer items-center justify-between rounded-sm text-xl font-normal hover:opacity-70 motion-safe:transition-opacity"
                >
                  <span>
                    {theme === "dark" ? t("theme.day") : t("theme.night")}
                  </span>
                  {theme === "dark" ? (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-5 shrink-0"
                      aria-hidden="true"
                    >
                      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
                    </svg>
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-5 shrink-0"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="4" />
                      <line x1="12" y1="2" x2="12" y2="4" />
                      <line x1="12" y1="20" x2="12" y2="22" />
                      <line x1="2" y1="12" x2="4" y2="12" />
                      <line x1="20" y1="12" x2="22" y2="12" />
                      <line x1="4.9" y1="4.9" x2="6.3" y2="6.3" />
                      <line x1="17.7" y1="17.7" x2="19.1" y2="19.1" />
                      <line x1="4.9" y1="19.1" x2="6.3" y2="17.7" />
                      <line x1="17.7" y1="6.3" x2="19.1" y2="4.9" />
                    </svg>
                  )}
                </button>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </dialog>
  );
}

export function MobileNavTrigger() {
  const { t } = useTranslator();
  return (
    <button
      type="button"
      commandfor={MOBILE_NAV_DRAWER_ID}
      command="show-modal"
      className="button-icon focus-visible:outline-accent inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded px-1 font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-[color,background-color,border-color,transform] motion-safe:active:scale-[0.97]"
      aria-label={t("header.menu")}
      aria-controls={MOBILE_NAV_DRAWER_ID}
      aria-haspopup="dialog"
      data-testid="nav-trigger"
      onClick={() => openDialogFallback(MOBILE_NAV_DRAWER_ID)}
    >
      <img
        src="/icons/icon-menu.svg"
        alt=""
        className="menu-trigger-icon size-5"
        aria-hidden="true"
      />
    </button>
  );
}
