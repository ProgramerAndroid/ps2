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

  // Only the close button closes the window (plus navigating to another page).
  useEffect(() => {
    if (!open) return;
    // Stop the page behind the window from scrolling while it is open.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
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
        className={`fixed inset-0 z-[100] flex h-dvh w-screen items-center justify-center overflow-hidden p-4 motion-safe:transition-opacity motion-safe:duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        {/* The blurred photograph is the backdrop; the content sits directly on it. */}
        <img
          src="/brand/hero-photo.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-black/50"
        />
        <aside
          ref={dialogRef}
          id={panelId}
          role="dialog"
          aria-modal="true"
          aria-label={label}
          tabIndex={-1}
          className={`relative flex max-h-[85dvh] w-full max-w-[560px] flex-col outline-none motion-safe:transition-[opacity,transform] motion-safe:duration-300 ${
            open ? "scale-100 opacity-100" : "scale-95 opacity-0"
          }`}
        >
          <div className="border-white/30 flex h-14 shrink-0 items-center justify-between border-b px-6">
            {variant === "product" ? (
              <span className="font-nav text-white text-sm font-medium tracking-[0.15em] uppercase">
                {label}
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("common.close")}
              className="ms-auto inline-flex size-14 cursor-pointer items-center justify-center rounded-full text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:transition-opacity hover:opacity-70"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                className="size-8"
                aria-hidden="true"
              >
                <line x1="5" y1="5" x2="19" y2="19" />
                <line x1="19" y1="5" x2="5" y2="19" />
              </svg>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-6">
            {INTRO_PARAGRAPHS.map((paragraph) => (
              <p
                key={paragraph}
                className="text-white mb-5 text-base leading-relaxed"
              >
                {paragraph}
              </p>
            ))}
          </div>
          <div className="border-white/30 flex shrink-0 flex-col items-center justify-center gap-2 border-t px-6 py-4">
            <button
              type="button"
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
            <span className="font-nav text-white text-base font-medium">
              {label}
            </span>
          </div>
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
