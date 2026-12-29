// Builds the text that ISKRA embeds for a product (step 15). Pure function, no network calls.
// Price, variants and availability are deliberately not inputs: they change often and are
// verified live from Shopify, so they must never change the index text. List fields are
// normalised (trimmed, de-duplicated, sorted) so their order does not change the text either.

export type IskraTextSource = {
  title: string;
  category?: string | null;
  style?: string | null;
  era?: string | null;
  materials?: readonly string[] | null;
  colors?: readonly string[] | null;
  description?: string | null;
};

function collapse(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function normalizeTerms(values: readonly string[] | null | undefined): string[] {
  if (!values) return [];
  const seen = new Map<string, string>();
  for (const raw of values) {
    const term = collapse(raw);
    if (term === "") continue;
    const key = term.toLowerCase();
    if (!seen.has(key)) seen.set(key, term);
  }
  return [...seen.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([, term]) => term);
}

function normalizeText(value: string | null | undefined): string {
  return value ? collapse(value) : "";
}

/** Fixed field order; empty fields are omitted. Same input (in any list order) gives the same text. */
export function buildIskraText(source: IskraTextSource): string {
  const lines: string[] = [];
  const add = (label: string, value: string) => {
    if (value !== "") lines.push(`${label}: ${value}`);
  };

  add("Title", normalizeText(source.title));
  add("Category", normalizeText(source.category));
  add("Style", normalizeText(source.style));
  add("Era", normalizeText(source.era));
  add("Materials", normalizeTerms(source.materials).join(", "));
  add("Colors", normalizeTerms(source.colors).join(", "));
  add("Description", normalizeText(source.description));

  return lines.join("\n");
}
