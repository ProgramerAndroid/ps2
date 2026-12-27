import { type ReactNode, useEffect, useState } from "react";
import { Link, useLocation } from "react-router";

import {
  closeMobileNavDrawer,
  MOBILE_NAV_DRAWER_ID,
  openDialogFallback,
} from "~/lib/cart-drawer";
import { LOCALES, saveLocale, useTranslator } from "~/lib/i18n";
import { applyTheme, readTheme, type Theme } from "~/lib/theme";

import { AI_CURATOR_STAR_POINTS } from "./AiCuratorPanel";

/**
 * Menu item label: a spark appears in a reserved slot on the left and the text nudges
 * right. The parent must have the `group` class.
 */
function MenuItemLabel({ children, active = false }: { children: ReactNode; active?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className={`menu-spark size-4 shrink-0 -rotate-45 scale-50 opacity-0 motion-safe:transition-[opacity,transform] motion-safe:duration-300 group-hover:rotate-0 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:rotate-0 group-focus-visible:scale-100 group-focus-visible:opacity-100${active ? " menu-spark-active" : ""}`}
        aria-hidden="true"
      >
        <polygon points={AI_CURATOR_STAR_POINTS} />
      </svg>
      <span className="motion-safe:transition-transform motion-safe:duration-300 group-hover:translate-x-1.5 group-focus-visible:translate-x-1.5">
        {children}
      </span>
    </span>
  );
}

function ArrowIcon() {
  return (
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
  );
}

/** Shows the theme the button will switch to: a moon in day mode, a sun in night mode. */
function ThemeIcon({ theme }: { theme: Theme }) {
  const iconProps = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "size-5 shrink-0",
    "aria-hidden": true,
  };

  if (theme === "dark") {
    return (
      <svg {...iconProps}>
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
    );
  }

  return (
    <svg {...iconProps}>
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
  );
}

/** A top-level link is active on its own page and on any page below it (/collections/…). */
function isMenuLinkActive(linkPath: string, pathname: string): boolean {
  return linkPath === "/" ? pathname === "/" : pathname.startsWith(linkPath);
}

export function MobileNav() {
  const { t, locale } = useTranslator();
  const { pathname } = useLocation();
  const [theme, setTheme] = useState<Theme>("light");

  const menuLinks = [
    { to: "/", label: t("nav.home") },
    { to: "/collections", label: t("nav.collections") },
    { to: "/about", label: t("nav.ourStory") },
  ];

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
            className="button-icon focus-visible:outline-accent relative -me-3 ms-auto inline-flex h-11 w-11 cursor-pointer md:-me-[17px] md:h-14 md:w-14 items-center justify-center rounded font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-[color,background-color,border-color,transform] motion-safe:active:scale-[0.97]"
            aria-label={t("common.close")}
            onClick={() => closeMobileNavDrawer()}
          >
            {/* Phones: the hamburger rotates 90° as the menu opens (see .menu-close-hamburger). */}
            <img
              src="/icons/icon-menu.svg"
              alt=""
              className="menu-close-hamburger absolute inset-0 m-auto size-5 md:hidden"
              aria-hidden="true"
            />
            {/* Desktop only: the × close icon. */}
            <img
              src="/icons/icon-x.svg"
              alt=""
              className="menu-close-x absolute inset-0 m-auto hidden size-5 md:block md:size-7"
              aria-hidden="true"
            />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <nav aria-label={t("header.mobileNav")} className="relative">
            {/* One spark that travels down the list, revealing each item (see .travel-spark). */}
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="travel-spark pointer-events-none absolute start-0 size-4"
              aria-hidden="true"
            >
              <polygon points={AI_CURATOR_STAR_POINTS} />
            </svg>
            <ul role="list" className="flex flex-col divide-y divide-black">
              {menuLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="group min-h-touch-target text-on-surface flex items-center justify-between rounded-sm text-xl font-normal no-underline hover:opacity-70 motion-safe:transition-opacity"
                    onClick={() => closeMobileNavDrawer()}
                  >
                    <MenuItemLabel active={isMenuLinkActive(link.to, pathname)}>
                      {link.label}
                    </MenuItemLabel>
                    <ArrowIcon />
                  </Link>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-pressed={theme === "dark"}
                  className="group min-h-touch-target text-on-surface flex w-full cursor-pointer items-center justify-between rounded-sm text-xl font-normal hover:opacity-70 motion-safe:transition-opacity"
                >
                  <MenuItemLabel>
                    {theme === "dark" ? t("theme.day") : t("theme.night")}
                  </MenuItemLabel>
                  <ThemeIcon theme={theme} />
                </button>
              </li>
              <li className="min-h-touch-target text-on-surface flex items-center justify-between gap-4 rounded-sm text-xl font-normal">
                <span className="flex min-w-0 items-center gap-2">
                  {/* Same reserved spark slot as the links, so the label lines up with them. */}
                  <span className="size-4 shrink-0" aria-hidden="true" />
                  <span>{t("menu.language")}</span>
                </span>
                <div role="group" aria-label={t("menu.language")} className="-me-3 flex gap-1">
                  {LOCALES.map((code) => (
                    <button
                      key={code}
                      type="button"
                      aria-pressed={locale === code}
                      onClick={() => saveLocale(code)}
                      className={`min-h-touch-target focus-visible:outline-accent rounded-sm px-3 text-base uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 hover:text-on-surface ${locale === code ? "text-on-surface font-medium underline underline-offset-4" : "text-on-surface-secondary font-normal"}`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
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
