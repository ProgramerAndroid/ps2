import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useLocation } from "react-router";

import { useTranslator } from "~/lib/i18n";

// Eight-pointed star: outer points at every 45°, inner points halfway between them.
export const AI_CURATOR_STAR_POINTS =
  "12,1 13.53,8.3 19.78,4.22 15.7,10.47 23,12 15.7,13.53 19.78,19.78 13.53,15.7 12,23 10.47,15.7 4.22,19.78 8.3,13.53 1,12 8.3,10.47 4.22,4.22 10.47,8.3";

const INTRO_PARAGRAPHS = [
  "Every story begins with a spark.",
  "Sometimes, all it takes is a single object, a specific color, or one small detail to ignite the imagination.",
  "I uncover unexpected connections, find harmony across different eras, and help create compositions that truly express who you are.",
  "I am Iskra.",
];

type AiCuratorContextValue = {
  open: boolean;
  toggle: () => void;
  openPanel: () => void;
  panelId: string;
};

const AiCuratorContext = createContext<AiCuratorContextValue | null>(null);

/**
 * Owns the AI curator dialog: a softly blurred backdrop with a minimal window centred on
 * screen. Shares its open state with the buttons inside `children` via `useAiCurator`.
 *
 * - `product`: the window title is shown at the top.
 * - `home`: no title at the top; a FAB-style "Inspire me" button sits below the content.
 */
export function AiCuratorProvider({
  children,
  variant = "product",
}: {
  children: ReactNode;
  variant?: "product" | "home";
}) {
  const { t } = useTranslator();
  const label = t("aiCurator.label");
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const dialogRef = useRef<HTMLElement>(null);
  const location = useLocation();

  // Any navigation (the page Back button, browser back, or a link) closes the window.
  useEffect(() => {
    setOpen(false);
  }, [location.key]);

  useEffect(() => {
    if (!open) return;
    dialogRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const value = useMemo<AiCuratorContextValue>(
    () => ({
      open,
      toggle: () => setOpen((current) => !current),
      openPanel: () => setOpen(true),
      panelId,
    }),
    [open, panelId],
  );

  return (
    <AiCuratorContext.Provider value={value}>
      {children}
      <div
        inert={!open}
        onClick={(event) => {
          // Clicking the blurred backdrop (not the window itself) closes it.
          if (event.target === event.currentTarget) setOpen(false);
        }}
        className={`fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm motion-safe:transition-[opacity,backdrop-filter] motion-safe:duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <aside
          ref={dialogRef}
          id={panelId}
          role="dialog"
          aria-modal="true"
          aria-label={label}
          tabIndex={-1}
          className={`bg-surface border-border flex max-h-[80dvh] w-full max-w-[560px] flex-col rounded-2xl border shadow-xl outline-none motion-safe:transition-[opacity,transform] motion-safe:duration-300 ${
            open ? "scale-100 opacity-100" : "scale-95 opacity-0"
          }`}
        >
          <div className="border-border flex h-14 shrink-0 items-center justify-between border-b px-6">
            {variant === "product" ? (
              <span className="font-nav text-on-surface text-sm font-medium tracking-[0.15em] uppercase">
                {label}
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("common.close")}
              className="text-on-surface focus-visible:outline-accent ms-auto inline-flex size-11 cursor-pointer items-center justify-center rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 hover:opacity-70"
            >
              <img
                src="/icons/icon-x.svg"
                alt=""
                className="size-5"
                aria-hidden="true"
              />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-6">
            {INTRO_PARAGRAPHS.map((paragraph) => (
              <p
                key={paragraph}
                className="text-on-surface mb-5 text-base leading-relaxed"
              >
                {paragraph}
              </p>
            ))}
          </div>
          {variant === "home" ? (
            <div className="border-border flex shrink-0 flex-col items-center justify-center gap-2 border-t px-6 py-4">
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={label}
                className="focus-visible:outline-accent flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-full bg-black text-white shadow-lg motion-safe:transition-shadow motion-safe:duration-300 hover:shadow-[0_0_24px_6px_rgba(255,255,255,0.35)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="size-7"
                  aria-hidden="true"
                >
                  <polygon points={AI_CURATOR_STAR_POINTS} />
                </svg>
              </button>
              <span className="font-nav text-on-surface text-base font-medium">
                {label}
              </span>
            </div>
          ) : null}
        </aside>
      </div>
    </AiCuratorContext.Provider>
  );
}

export function useAiCurator() {
  const context = useContext(AiCuratorContext);
  if (!context)
    throw new Error("useAiCurator must be used inside AiCuratorProvider");
  return context;
}
