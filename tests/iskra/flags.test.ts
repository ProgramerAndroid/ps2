import { describe, expect, it } from "vitest";
import { readIskraFlags } from "../../app/lib/iskra-config";
import { blockNetwork } from "./offline";

blockNetwork();

describe("ISKRA feature flags (step 2)", () => {
  it("is fully off with no env, so no service calls occur by default", () => {
    expect(readIskraFlags(undefined)).toEqual({ enabled: false, vectorEnabled: false, aiEnabled: false });
    expect(readIskraFlags({})).toEqual({ enabled: false, vectorEnabled: false, aiEnabled: false });
  });

  it("treats only true or 1 (any case, trimmed) as on", () => {
    expect(readIskraFlags({ ISKRA_ENABLED: "TRUE" }).enabled).toBe(true);
    expect(readIskraFlags({ ISKRA_ENABLED: " 1 " }).enabled).toBe(true);
    expect(readIskraFlags({ ISKRA_ENABLED: "yes" }).enabled).toBe(false);
    expect(readIskraFlags({ ISKRA_ENABLED: "" }).enabled).toBe(false);
  });

  it("keeps vector and AI off unless the master switch is on", () => {
    const flags = readIskraFlags({ ISKRA_VECTOR_ENABLED: "true", ISKRA_AI_ENABLED: "true" });
    expect(flags.vectorEnabled).toBe(false);
    expect(flags.aiEnabled).toBe(false);
  });

  it("turns vector and AI on independently when the master switch is on", () => {
    const flags = readIskraFlags({ ISKRA_ENABLED: "true", ISKRA_VECTOR_ENABLED: "true" });
    expect(flags).toEqual({ enabled: true, vectorEnabled: true, aiEnabled: false });
  });
});
