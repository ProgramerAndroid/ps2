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
    <line x1="12" y1="5" x2="12" y2="19" />
    <polyline points="5 12 12 19 19 12" />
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
    <line x1="12" y1="19" x2="12" y2="5" />
    <polyline points="5 12 12 5 19 12" />
  </svg>
);

const SECTION_SELECTOR = "[data-scroll-section]";
// Viewport y (px) where a section counts as "reached": the 64px header plus a margin.
const SECTION_ANCHOR_Y = 96;

function isAtPageBottom() {
  return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
}

/**
 * Floating button, bottom centre. Scrolls to the next home-page section (marked with
 * `data-scroll-section`). Once the page is at its bottom, it turns into an up arrow
 * that scrolls back to the top.
 */
export function ScrollToNewArrivalsButton() {
  const { t } = useTranslator();
  const [atBottom, setAtBottom] = useState(false);

  useEffect(() => {
    const update = () => setAtBottom(isAtPageBottom());
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const handleClick = () => {
    if (atBottom) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const sections = Array.from(document.querySelectorAll<HTMLElement>(SECTION_SELECTOR));
    // The current section is the last one whose top has reached the anchor line
    // (just below the sticky header). The next section is the one after it.
    let currentIndex = -1;
    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= SECTION_ANCHOR_Y) currentIndex = index;
    });
    const next = sections[currentIndex + 1];

    if (next) {
      next.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });
    }
  };

  return (
    <button
      type="button"
      aria-label={atBottom ? t("scroll.top") : t("scroll.next")}
      onClick={handleClick}
      className="focus-visible:outline-accent fixed bottom-6 left-1/2 z-40 flex size-14 -translate-x-1/2 items-center justify-center rounded-full bg-white text-black shadow-xl motion-safe:transition-transform motion-safe:active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      {atBottom ? ICON_UP : ICON_DOWN}
    </button>
  );
}
