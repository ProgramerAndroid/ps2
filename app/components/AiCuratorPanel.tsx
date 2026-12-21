import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useTranslator } from "~/lib/i18n";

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
 * Owns the AI curator side panel (420px on desktop, full width on small screens) and
 * shares its open state with the buttons inside `children` via `useAiCurator`.
 */
export function AiCuratorProvider({ children }: { children: ReactNode }) {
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
      <aside
        id={panelId}
        role="complementary"
        aria-label={label}
        inert={!open}
        className={`bg-surface border-border fixed inset-x-0 bottom-0 z-50 flex h-[85dvh] flex-col rounded-t-2xl border-t shadow-xl motion-safe:transition-transform motion-safe:duration-300 md:inset-x-auto md:inset-y-0 md:right-0 md:h-auto md:w-[420px] md:max-w-full md:rounded-none md:border-t-0 md:border-l ${
          open
            ? "translate-y-0 md:translate-x-0"
            : "translate-y-full md:translate-x-full md:translate-y-0"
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
            <img
              src="/icons/icon-x.svg"
              alt=""
              className="size-5"
              aria-hidden="true"
            />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-8">
          {INTRO_PARAGRAPHS.map((paragraph) => (
            <p
              key={paragraph}
              className="text-on-surface mb-5 text-base leading-relaxed"
            >
              {paragraph}
            </p>
          ))}
        </div>
      </aside>
    </AiCuratorContext.Provider>
  );
}

export function useAiCurator() {
  const context = useContext(AiCuratorContext);
  if (!context)
    throw new Error("useAiCurator must be used inside AiCuratorProvider");
  return context;
}
