import { describe, expect, it } from "vitest";
import { selectCandidates } from "../../app/lib/iskra-candidates";
import { fixtureProductId } from "./catalog.fixture";
import { blockNetwork } from "./offline";

blockNetwork();

const A = { id: fixtureProductId("A") };
const C = { id: fixtureProductId("C") };
const D = { id: fixtureProductId("D") };

describe("ISKRA candidate selection (step 7)", () => {
  it("given A,C,C,D with A as source and D excluded, only C remains", () => {
    const result = selectCandidates([A, C, C, D], { sourceId: A.id, excludedIds: [D.id] });
    expect(result.map((item) => item.id)).toEqual([C.id]);
  });

  it("keeps the first occurrence and the original order", () => {
    const result = selectCandidates([D, C, D, C]);
    expect(result.map((item) => item.id)).toEqual([D.id, C.id]);
  });

  it("drops the source product even when it is not excluded", () => {
    expect(selectCandidates([A, C], { sourceId: A.id }).map((item) => item.id)).toEqual([C.id]);
  });

  it("returns an empty list when every candidate is removed", () => {
    expect(selectCandidates([A, A], { sourceId: A.id })).toEqual([]);
    expect(selectCandidates([], { sourceId: null })).toEqual([]);
  });
});
