import { useTranslator } from "~/lib/i18n";

import { useAiCurator } from "./AiCuratorPanel";

// Eight-pointed star: outer points at every 45°, inner points halfway between them.
const STAR_POINTS =
  "12,1 13.53,8.3 19.78,4.22 15.7,10.47 23,12 15.7,13.53 19.78,19.78 13.53,15.7 12,23 10.47,15.7 4.22,19.78 8.3,13.53 1,12 8.3,10.47 4.22,4.22 10.47,8.3";

/**
 * 60px floating action button, bottom centre. Hovering (or focusing) it glows and shows
 * the label beside it. Clicking it toggles the AI curator side panel.
 */
export function AiCuratorFab() {
  const { t } = useTranslator();
  const label = t("aiCurator.label");
  const { open, toggle, panelId } = useAiCurator();

  return (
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
        onClick={toggle}
        className="focus-visible:outline-accent flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-full bg-black text-white shadow-lg motion-safe:transition-shadow motion-safe:duration-300 hover:shadow-[0_0_24px_6px_rgba(255,255,255,0.35)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className="size-7"
          aria-hidden="true"
        >
          <polygon points={STAR_POINTS} />
        </svg>
      </button>
    </div>
  );
}
