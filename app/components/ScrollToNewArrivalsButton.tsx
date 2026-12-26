import { useEffect, useState } from "react";

import { useTranslator } from "~/lib/i18n";

const ICON_DOWN = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-5"
    aria-hidden="true"
  >
    <line x1="12" y1="2" x2="12" y2="22" />
    <polyline points="1 13 12 22 23 13" />
  </svg>
);

const ICON_UP = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-5"
    aria-hidden="true"
  >
    <line x1="12" y1="22" x2="12" y2="2" />
    <polyline points="1 11 12 2 23 11" />
  </svg>
);

const SECTION_SELECTOR = "[data-scroll-section]";
// Viewport y (px) where a section counts as "reached": the 64px header plus a margin.
const SECTION_ANCHOR_Y = 96;
// Sticky header height (h-16). Sections scroll so their top lands just below it.
const HEADER_OFFSET = 64;
// Mobile browser toolbars and fractional heights make an exact bottom check unreliable.
const BOTTOM_TOLERANCE = 8;

function isAtPageBottom() {
  const scrollHeight = document.documentElement.scrollHeight;
  const viewportBottom = window.scrollY + window.innerHeight;
  return viewportBottom >= scrollHeight - BOTTOM_TOLERANCE;
}

function scrollToY(top: number) {
  window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
}

/**
 * Floating button, bottom centre. Scrolls to the next home-page section (marked with
 * `data-scroll-section`). Once the page is at its bottom, it turns into an up arrow
 * that scrolls back to the top.
 */
export function ScrollToNewArrivalsButton() {
  const { t } = useTranslator();
  const [atBottom, setAtBottom] = useState(false);
  // True while the hero (the first marked section) still covers the top of the screen.
  const [overHero, setOverHero] = useState(true);
  // On mobile, while the hero is on screen, the button sits on the seam between the
  // two hero panels (their stacked boundary). Viewport y of that seam, or null.
  // Also centred on the hero section itself, so it lines up with the hero's buttons.
  const [seat, setSeat] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    const update = () => {
      setAtBottom(isAtPageBottom());
      const hero = document.querySelector<HTMLElement>(SECTION_SELECTOR);
      const heroRect = hero?.getBoundingClientRect();
      const heroVisible = heroRect ? heroRect.bottom > SECTION_ANCHOR_Y : false;
      setOverHero(heroVisible);

      const isMobile = window.matchMedia("(max-width: 767px)").matches;
      const firstPanel = hero?.firstElementChild as
        HTMLElement | null | undefined;
      setSeat(
        isMobile && heroVisible && heroRect && firstPanel
          ? {
              top: firstPanel.getBoundingClientRect().bottom,
              left: heroRect.left + heroRect.width / 2,
            }
          : null,
      );
    };
    update();
    const viewport = window.visualViewport;
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    viewport?.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      viewport?.removeEventListener("resize", update);
    };
  }, []);

  const handleClick = () => {
    if (isAtPageBottom()) {
      scrollToY(0);
      return;
    }

    const sections = Array.from(
      document.querySelectorAll<HTMLElement>(SECTION_SELECTOR),
    );
    // The current section is the last one whose top has reached the anchor line
    // (just below the sticky header). The next section is the one after it.
    let currentIndex = -1;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= SECTION_ANCHOR_Y)
        currentIndex = index;
    });
    const next = sections[currentIndex + 1];

    if (next) {
      const top =
        next.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
      scrollToY(top);
    } else {
      scrollToY(document.documentElement.scrollHeight);
    }
  };

  return (
    <button
      type="button"
      aria-label={atBottom ? t("scroll.top") : t("scroll.next")}
      onClick={handleClick}
      style={seat ? { top: seat.top - 30, left: seat.left } : undefined}
      className={`scroll-fab focus-visible:outline-accent fixed left-1/2 z-40 flex h-[60px] w-[60px] -translate-x-1/2 items-center justify-center rounded-full shadow-xl ${seat === null ? "bottom-6" : ""} ${overHero ? "bg-white text-black" : "bg-black text-white"} motion-safe:transition-transform motion-safe:active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2`}
    >
      {atBottom ? ICON_UP : ICON_DOWN}
    </button>
  );
}
