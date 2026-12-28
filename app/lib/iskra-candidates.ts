// Candidate filtering for ISKRA (step 7): drop duplicates, the source product, and excluded IDs.
// Pure: keeps the first occurrence of each ID and the original order.

export type IskraIdentified = { id: string };

export type SelectCandidatesOptions = {
  /** The product the user is viewing; never recommended back to them. */
  sourceId?: string | null;
  /** IDs to drop, e.g. products already shown in this chat (step 41). */
  excludedIds?: readonly string[];
};

export function selectCandidates<T extends IskraIdentified>(
  items: readonly T[],
  options: SelectCandidatesOptions = {},
): T[] {
  const blocked = new Set<string>(options.excludedIds ?? []);
  if (options.sourceId) blocked.add(options.sourceId);

  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    if (blocked.has(item.id) || seen.has(item.id)) continue;
    seen.add(item.id);
    result.push(item);
  }
  return result;
}
