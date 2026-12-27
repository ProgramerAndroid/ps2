import { useState } from "react";
import { Link } from "react-router";

import { useTranslator } from "~/lib/i18n";
import type { HomeHeroData } from "~/lib/home-hero";

import { useAiCurator } from "./AiCuratorPanel";

const pillClass =
  "focus-visible:outline-accent inline-flex h-11 items-center justify-center rounded-full bg-white px-8 text-base font-normal text-black no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-transform motion-safe:active:scale-[0.97]";

/**
 * Two-panel home hero: a text panel on black beside the store's featured collection
 * (its image and name) on the right. Falls back to the static photo if the store has
 * no collection image.
 */
export function HomeHero({ hero }: { hero: HomeHeroData }) {
  const { t } = useTranslator();
  const {
    open: aiOpen,
    openPanel: openAiCurator,
    panelId: aiPanelId,
  } = useAiCurator();
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const image =
    hero.image && hero.image.url !== failedImageUrl ? hero.image : null;

  return (
    <section
      data-scroll-section
      className="bleed-full grid min-h-[70dvh] grid-cols-1 md:min-h-[calc(100dvh-4rem)] md:grid-cols-2"
      aria-labelledby="hero-heading"
    >
      <div className="flex flex-col items-center justify-center gap-8 bg-black px-8 py-20 text-center text-white">
        <div className="font-nav flex flex-col justify-center px-4 uppercase md:min-h-[10rem]">
          <p className="text-xl leading-snug font-medium tracking-[0.04em] md:text-2xl">
            {t("home.heroLeftTitle")}
          </p>
          {t("home.heroLeftSubtitle") ? (
            <p className="text-2xl leading-snug font-medium tracking-[0.04em] md:text-3xl">
              {t("home.heroLeftSubtitle")}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={openAiCurator}
          aria-controls={aiPanelId}
          aria-expanded={aiOpen}
          className={`${pillClass} cursor-pointer`}
        >
          {t("home.explore")}
        </button>
      </div>

      <div className="relative flex min-h-[50dvh] flex-col md:min-h-0 items-center justify-center gap-8 overflow-hidden bg-black px-8 py-20 text-center text-white">
        {image ? (
          <img
            src={image.url}
            alt={image.altText ?? ""}
            className="absolute inset-0 h-full w-full object-cover"
            loading="eager"
            fetchPriority="high"
            // An SSR image can fail before hydration attaches onError, so also check on mount.
            ref={(img) => {
              if (img?.complete && img.naturalWidth === 0)
                setFailedImageUrl(image.url);
            }}
            onError={() => setFailedImageUrl(image.url)}
          />
        ) : (
          <img
            src="/brand/hero-photo.jpg"
            alt=""
            aria-hidden="true"
            width={1891}
            height={753}
            className="absolute inset-0 h-full w-full object-cover grayscale"
            loading="eager"
            fetchPriority="high"
          />
        )}
        {image ? (
          <div
            aria-hidden="true"
            className="overlay-dark pointer-events-none absolute inset-0"
          />
        ) : null}
        <div className="relative flex flex-col justify-center font-nav uppercase md:min-h-[10rem]">
          <h2
            id="hero-heading"
            className="text-2xl leading-snug font-medium tracking-[0.04em] md:text-3xl"
          >
            {image ? hero.heading : t("home.heroRightTitle")}
          </h2>
          {!image ? (
            <p className="text-2xl leading-snug font-medium tracking-[0.04em] md:text-3xl">
              {t("home.heroRightSubtitle")}
            </p>
          ) : null}
        </div>
        <Link to={hero.to} className={`relative ${pillClass}`}>
          {t("home.discover")}
        </Link>
      </div>
    </section>
  );
}
