import { translatorFromRootMatch, useTranslator } from "~/lib/i18n";
import { SHOP_DISPLAY_NAME, SHOP_LOGO, formatPageTitle } from "~/lib/storefront-shop";

import type { Route } from "./+types/about";

export function meta({ matches }: Route.MetaArgs) {
  const { t } = translatorFromRootMatch(matches[0]);
  return [
    { title: formatPageTitle(t("nav.about"), SHOP_DISPLAY_NAME) },
    {
      name: "description",
      content: `${t("nav.about")}: ${SHOP_DISPLAY_NAME}.`,
    },
  ];
}

export default function About() {
  const { t } = useTranslator();
  return (
    <div className="max-w-page px-margin mx-auto w-full py-12">
      <div
        role="status"
        className="bg-interactive text-interactive-text type-body-sm mb-10 px-4 py-3 text-center font-medium"
      >
        {t("about.underConstruction")}
      </div>

      <div className="mx-auto flex max-w-2xl flex-col items-center gap-10">
        <img
          src={SHOP_LOGO.url}
          alt={SHOP_LOGO.altText ?? SHOP_DISPLAY_NAME}
          width={SHOP_LOGO.width ?? undefined}
          height={SHOP_LOGO.height ?? undefined}
          className="h-64 w-auto object-contain"
        />

        <p className="type-body-lg text-on-surface text-center leading-relaxed">
          Wierzę, że piękno nie przemija, a wyjątkowe przedmioty zasługują na więcej niż jedno życie.
          Moją misją jest odkrywać na nowo perełki vintage, przywracać im dawny blask i dawać im
          szansę, by ponownie stały się częścią czyjejś historii.
        </p>
      </div>
    </div>
  );
}
