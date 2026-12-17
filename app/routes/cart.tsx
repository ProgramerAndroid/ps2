import { ShopPayButton } from "@shopify/hydrogen/react";
import { useEffect } from "react";

import { publishCartViewed } from "~/components/AnalyticsTrackers";
import { CartLineItem } from "~/components/CartDrawer";
import { useCart } from "~/lib/cart";
import { translatorFromRootMatch, useTranslator } from "~/lib/i18n";
import { formatPrice } from "~/lib/money";
import { formatPageTitle, getShopNameFromRootMatch } from "~/lib/storefront-shop";

import type { Route } from "./+types/cart";

export function meta({ matches }: Route.MetaArgs) {
  const { t } = translatorFromRootMatch(matches[0]);
  return [{ title: formatPageTitle(t("cart.title"), getShopNameFromRootMatch(matches[0])) }];
}

export default function CartRoute() {
  const { t, intlLocale } = useTranslator();
  const cart = useCart((state) => state.data);
  const loading = useCart((state) => state.loading);
  const lines = cart.lines.nodes;

  useEffect(() => {
    publishCartViewed(cart);
  }, [cart]);

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="max-w-page px-margin mx-auto w-full flex-1 py-12"
    >
      <h1 id="cart-page-title" tabIndex={-1} className="type-display text-on-surface mb-8">
        {t("cart.title")}
      </h1>
      {loading ? <p className="text-on-surface-secondary">{t("cart.loading")}</p> : null}
      {!loading && lines.length === 0 ? (
        <div>
          <p className="text-on-surface font-medium">{t("cart.empty")}</p>
          <p className="text-on-surface-secondary mt-2 text-sm">{t("cart.emptyHint")}</p>
        </div>
      ) : null}
      {lines.length > 0 ? (
        <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
          <ul role="list" className="divide-border divide-y">
            {lines.map((line) => (
              <CartLineItem key={line.id} line={line} emptyCartFocusId="cart-page-title" />
            ))}
          </ul>
          <aside className="border-border h-fit rounded border p-4" aria-label={t("cart.summary")}>
            <div className="flex items-center justify-between">
              <span className="text-on-surface text-sm font-medium">{t("cart.estimatedTotal")}</span>
              <span className="text-on-surface text-base font-medium">
                {formatPrice(cart.cost.totalAmount, intlLocale)}
              </span>
            </div>
            <p className="text-on-surface-secondary mt-3 text-xs">{t("cart.taxesShipping")}</p>
            {cart.checkoutUrl ? (
              <div className="mt-4 grid gap-3">
                <ShopPayButton width="100%" borderRadius="8px" />
                <a
                  href={cart.checkoutUrl}
                  className="rounded-button button-primary focus-visible:outline-accent inline-flex h-11 w-full items-center justify-center gap-2 px-4 text-sm font-medium no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-[color,background-color,border-color,transform] motion-safe:active:scale-[0.97]"
                >
                  {t("cart.checkout")}
                </a>
              </div>
            ) : null}
          </aside>
        </div>
      ) : null}
    </main>
  );
}
