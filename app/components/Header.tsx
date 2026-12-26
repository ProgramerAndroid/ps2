import { Link } from "react-router";

import { useCart } from "~/lib/cart";
import {
  CART_DRAWER_ID,
  MOBILE_NAV_DRAWER_ID,
  SEARCH_DRAWER_ID,
  openDialogFallback,
  openDialogFromLinkClick,
} from "~/lib/cart-drawer";
import { useTranslator } from "~/lib/i18n";
import type { StorefrontShop } from "~/lib/storefront-shop";

import { MobileNav, MobileNavTrigger } from "./MobileNav";

function displayCount(count: number) {
  return count > 99 ? "99+" : String(count);
}

const iconLinkClass =
  "text-header-text focus-visible:outline-accent inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded md:h-11 md:w-11 hover:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-opacity";

export function Header({ shopInfo }: { shopInfo: StorefrontShop }) {
  const { t, plural } = useTranslator();
  const totalQuantity = useCart((state) => state.data.totalQuantity);

  return (
    <header className="border-border bg-header sticky top-0 z-40 border-b">
      {/* Three columns: categories left, brand centred, utility icons right. */}
      <div
        className="text-header-text max-w-page px-margin relative mx-auto grid h-16 w-full grid-cols-[1fr_auto_1fr] items-center"
        data-header-nav-group
      >
        <div className="flex min-w-0 items-center gap-2">
          <div
            className="-ms-2 hidden shrink-0 max-md:block"
            data-hamburger-wrapper
          >
            <MobileNavTrigger />
          </div>
          <Link
            to="/"
            aria-label={shopInfo.name}
            title={shopInfo.name}
            className="focus-visible:outline-accent inline-flex shrink-0 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <img
              src="/brand/logo_v5.svg"
              alt=""
              width={48}
              height={80}
              className="h-10 w-auto object-contain md:h-12"
            />
          </Link>
          <nav
            aria-label={t("header.mainNav")}
            className="hidden items-center gap-8 md:flex"
            data-desktop-nav
          >
            <button
              type="button"
              commandfor={MOBILE_NAV_DRAWER_ID}
              command="show-modal"
              aria-controls={MOBILE_NAV_DRAWER_ID}
              aria-haspopup="dialog"
              className="font-nav text-header-text focus-visible:outline-accent cursor-pointer rounded-sm text-xs font-medium tracking-[0.2em] whitespace-nowrap uppercase hover:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-opacity"
              onClick={() => openDialogFallback(MOBILE_NAV_DRAWER_ID)}
            >
              MENU
            </button>
          </nav>
        </div>

        <span className="font-nav max-md:text-black max-md:dark:text-white text-sm leading-none font-bold tracking-[0.05em] whitespace-nowrap uppercase md:text-2xl md:tracking-[0.15em]">
          {shopInfo.name}
        </span>

        <div className="flex items-center justify-end">
          <Link
            to="/search"
            className={iconLinkClass}
            aria-label={t("common.search")}
            aria-controls={SEARCH_DRAWER_ID}
            aria-haspopup="dialog"
            data-testid="search-trigger"
            onClick={(event) =>
              openDialogFromLinkClick(event, SEARCH_DRAWER_ID)
            }
          >
            <img
              src="/icons/icon-search.svg"
              alt=""
              className="size-6"
              aria-hidden="true"
            />
          </Link>
          <Link
            to="/account"
            className={iconLinkClass}
            aria-label={t("nav.account")}
          >
            <img
              src="/icons/icon-user.svg"
              alt=""
              className="size-6"
              aria-hidden="true"
            />
          </Link>
          <Link
            to="/cart"
            className="text-header-text focus-visible:outline-accent relative inline-flex h-10 w-10 cursor-pointer md:h-11 md:w-11 items-center justify-center rounded hover:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition motion-safe:active:scale-[0.97]"
            aria-label={plural("header.cartLabel", totalQuantity)}
            aria-controls={CART_DRAWER_ID}
            aria-haspopup="dialog"
            data-testid="cart-trigger"
            onClick={(event) => openDialogFromLinkClick(event, CART_DRAWER_ID)}
          >
            <span
              className="relative inline-flex size-6 shrink-0 items-center justify-center"
              aria-hidden="true"
            >
              <img src="/icons/icon-cart.svg" alt="" className="size-6" />
              {totalQuantity > 0 ? (
                <span className="bg-header-text text-header absolute end-0 top-0 flex h-5 min-w-5 translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full px-1 text-xs font-medium">
                  {displayCount(totalQuantity)}
                </span>
              ) : null}
            </span>
          </Link>
          <span aria-live="polite" aria-atomic="true" className="sr-only">
            {plural("header.liveCart", totalQuantity)}
          </span>
        </div>
      </div>
      <MobileNav />
    </header>
  );
}
