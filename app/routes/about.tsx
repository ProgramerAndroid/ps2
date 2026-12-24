import { BackButton } from "~/components/BackButton";
import { translatorFromRootMatch, useTranslator } from "~/lib/i18n";
import { SHOP_DISPLAY_NAME, formatPageTitle } from "~/lib/storefront-shop";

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
    <div className="max-w-page px-margin mx-auto w-full pt-0 pb-12">
      <BackButton spacingClassName="mt-3 mb-4" />
      <div
        role="status"
        className="bg-interactive text-interactive-text type-body-sm mb-10 px-4 py-3 text-center font-medium"
      >
        {t("about.underConstruction")}
      </div>

      <div className="mx-auto flex max-w-2xl flex-col items-center gap-10">
        <img
          src="/brand/logo_big_v6.jpg"
          alt={SHOP_DISPLAY_NAME}
          width={1024}
          height={1024}
          className="h-64 w-auto object-contain max-md:rounded-2xl"
        />

        <p className="type-body-lg text-on-surface text-center leading-relaxed">
          Wierzę, że piękno nie przemija, a wyjątkowe przedmioty zasługują na
          więcej niż jedno życie. Moją misją jest odkrywać na nowo perełki
          vintage, przywracać im dawny blask i dawać im szansę, by ponownie
          stały się częścią czyjejś historii.
        </p>
      </div>
    </div>
  );
}
