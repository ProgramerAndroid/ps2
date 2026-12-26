import { useLocation, useNavigate } from "react-router";

import { useTranslator } from "~/lib/i18n";

/**
 * "← Back" link-style button. Goes back in history when there is a previous page in
 * this session, otherwise goes to `fallbackTo` (the home page), so it always leads
 * somewhere inside the storefront.
 */
export function BackButton({
  fallbackTo = "/",
  spacingClassName = "mt-0 mb-2",
}: {
  fallbackTo?: string;
  /** Tailwind margin classes for the space above and below the button. */
  spacingClassName?: string;
}) {
  const { t } = useTranslator();
  const navigate = useNavigate();
  const location = useLocation();
  // React Router uses the "default" key for the first entry, so there is no history to go back to.
  const hasHistory = location.key !== "default";

  return (
    <button
      type="button"
      onClick={() => {
        if (hasHistory) void navigate(-1);
        else void navigate(fallbackTo);
      }}
      className={`text-on-surface focus-visible:outline-accent ${spacingClassName} inline-flex h-8 items-center gap-2 rounded-sm text-sm font-normal hover:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-opacity`}
    >
      <span className="inline-flex size-4 shrink-0 items-center justify-center" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-4 rotate-180"
        >
          <line x1="5" y1="12" x2="19" y2="12" />
          <polyline points="12 5 19 12 12 19" />
        </svg>
      </span>
      <span>{t("product.back")}</span>
    </button>
  );
}
