import { Link } from "react-router";

import {
  closeMobileNavDrawer,
  MOBILE_NAV_DRAWER_ID,
  openDialogFallback,
} from "~/lib/cart-drawer";
import { useTranslator } from "~/lib/i18n";

export function MobileNav() {
  const { t } = useTranslator();
  return (
    <dialog
      id={MOBILE_NAV_DRAWER_ID}
      className="drawer-left bg-surface text-on-surface"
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
            className="button-icon focus-visible:outline-accent ms-auto inline-flex h-11 w-11 cursor-pointer md:h-14 md:w-14 items-center justify-center rounded font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-[color,background-color,border-color,transform] motion-safe:active:scale-[0.97]"
            aria-label={t("common.close")}
            onClick={() => closeMobileNavDrawer()}
          >
            <img
              src="/icons/icon-x.svg"
              alt=""
              className="size-5 md:size-7"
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
        className="size-5"
        aria-hidden="true"
      />
    </button>
  );
}
