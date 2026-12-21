import { useEffect, useId, useState } from "react";

import { useTranslator } from "~/lib/i18n";

// Eight-pointed star: outer points at every 45°, inner points halfway between them.
const STAR_POINTS =
  "12,1 13.53,8.3 19.78,4.22 15.7,10.47 23,12 15.7,13.53 19.78,19.78 13.53,15.7 12,23 10.47,15.7 4.22,19.78 8.3,13.53 1,12 8.3,10.47 4.22,4.22 10.47,8.3";

const INTRO_PARAGRAPHS = [
  "Every story begins with a spark.",
  "Sometimes, all it takes is a single object, a specific color, or one small detail to ignite the imagination.",
  "I uncover unexpected connections, find harmony across different eras, and help create compositions that truly express who you are.",
  "I am Iskra.",
];

/**
 * 60px floating action button, bottom centre. Hovering (or focusing) it glows and shows
 * the label beside it. Clicking it opens a 420px side panel (the chat interface, which
 * currently only shows an introduction).
 */
export function AiCuratorFab() {
  const { t } = useTranslator();
  const label = t("aiCurator.label");
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <div className="group fixed bottom-6 left-1/2 z-40 -translate-x-1/2">
        <span
          id="ai-curator-label"
          role="tooltip"
          className="font-nav pointer-events-none absolute top-1/2 right-full mr-3 -translate-y-1/2 bg-black px-3 py-2 text-sm whitespace-nowrap text-white opacity-0 motion-safe:transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
        >
          {label}
        </span>
        <button
          type="button"
          aria-label={label}
          aria-describedby="ai-curator-label"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="focus-visible:outline-accent flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-full bg-black text-white shadow-lg motion-safe:transition-shadow motion-safe:duration-300 hover:shadow-[0_0_24px_6px_rgba(255,255,255,0.35)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" className="size-7" aria-hidden="true">
            <polygon points={STAR_POINTS} />
          </svg>
        </button>
      </div>

      <aside
        id={panelId}
        role="complementary"
        aria-label={label}
        inert={!open}
        className={`bg-surface border-border fixed inset-y-0 right-0 z-50 flex w-[420px] max-w-full flex-col border-l shadow-xl motion-safe:transition-transform motion-safe:duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="border-border flex h-16 shrink-0 items-center justify-between border-b px-6">
          <span className="font-nav text-on-surface text-sm font-medium tracking-[0.15em] uppercase">
            {label}
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={t("common.close")}
            className="text-on-surface focus-visible:outline-accent inline-flex size-11 cursor-pointer items-center justify-center rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 hover:opacity-70"
          >
            <img src="/icons/icon-x.svg" alt="" className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-8">
          {INTRO_PARAGRAPHS.map((paragraph) => (
            <p key={paragraph} className="text-on-surface mb-5 text-base leading-relaxed">
              {paragraph}
            </p>
          ))}
        </div>
      </aside>
    </>
  );
}
