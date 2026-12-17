import type { PredictiveSearchStatus } from "@shopify/hydrogen";

import type { Translator } from "~/lib/i18n";

type SuggestionSummary = {
  status: PredictiveSearchStatus;
  result: { term: string; items: { products: readonly unknown[] } };
};

/**
 * Live-region text for the suggestion list. Only a settled result is
 * announced: the store flips to `loading` on every keystroke, and announcing
 * that would talk over the typist.
 */
export function describeSuggestions(
  { status, result }: SuggestionSummary,
  translator: Translator,
): string {
  if (status !== "success") return "";
  const count = result.items.products.length;
  if (count === 0) return translator.t("search.noSuggestions", { term: result.term });
  return translator.plural("search.suggestionCount", count, { term: result.term });
}
