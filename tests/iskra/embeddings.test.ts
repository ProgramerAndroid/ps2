// Step 20 local tests: the embeddings client with a fake fetch. No network calls.
// Checks that timeouts, HTTP 429, and wrong dimensions return no vectors.

import { describe, expect, it } from "vitest";

import { embedTexts, type EmbedOptions } from "../../app/lib/iskra-embeddings";

const KEY = "sk-test-not-a-real-key";
const DIMS = 1536;

function vector(value: number, length = DIMS): number[] {
  return Array.from({ length }, () => value);
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function options(fetchImpl: typeof fetch, extra: Partial<EmbedOptions> = {}): EmbedOptions {
  return { apiKey: KEY, fetchImpl, ...extra };
}

describe("embedTexts (step 20, mocked)", () => {
  it("returns vectors in input order, sorted by index", async () => {
    const fetchImpl = async () =>
      jsonResponse(200, {
        data: [
          { index: 1, embedding: vector(0.2) },
          { index: 0, embedding: vector(0.1) },
        ],
        usage: { total_tokens: 12 },
      });
    const result = await embedTexts(["first", "second"], options(fetchImpl as typeof fetch));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.vectors).toHaveLength(2);
    expect(result.vectors[0][0]).toBe(0.1);
    expect(result.vectors[1][0]).toBe(0.2);
    expect(result.totalTokens).toBe(12);
  });

  it("sends the model, 1536 dimensions, and the key only in the Authorization header", async () => {
    let seenBody: any;
    let seenHeaders: any;
    const fetchImpl = async (_url: unknown, init?: RequestInit) => {
      seenBody = JSON.parse(String(init?.body));
      seenHeaders = init?.headers;
      return jsonResponse(200, { data: [{ index: 0, embedding: vector(0.1) }], usage: { total_tokens: 3 } });
    };
    await embedTexts(["lamp"], options(fetchImpl as typeof fetch));
    expect(seenBody.model).toBe("text-embedding-3-small");
    expect(seenBody.dimensions).toBe(1536);
    expect(seenHeaders.Authorization).toBe(`Bearer ${KEY}`);
    expect(JSON.stringify(seenBody)).not.toContain(KEY);
  });

  it("a timeout returns no vectors", async () => {
    const fetchImpl = (_url: unknown, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
      });
    const result = await embedTexts(["lamp"], options(fetchImpl as typeof fetch, { timeoutMs: 20 }));
    expect(result).toEqual({ ok: false, error: { kind: "timeout", message: "No response within 20 ms." } });
    expect("vectors" in result).toBe(false);
  });

  it("HTTP 429 returns rate_limited and no vectors", async () => {
    const fetchImpl = async () => jsonResponse(429, { error: { message: "rate limit" } });
    const result = await embedTexts(["lamp"], options(fetchImpl as typeof fetch));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.kind).toBe("rate_limited");
    expect(result.error.status).toBe(429);
    expect("vectors" in result).toBe(false);
  });

  it("a vector with the wrong dimension returns dimensions and no vectors", async () => {
    const fetchImpl = async () =>
      jsonResponse(200, { data: [{ index: 0, embedding: vector(0.1, 1024) }], usage: { total_tokens: 3 } });
    const result = await embedTexts(["lamp"], options(fetchImpl as typeof fetch));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.kind).toBe("dimensions");
    expect("vectors" in result).toBe(false);
  });

  it("if one of several vectors has the wrong size, none are returned", async () => {
    const fetchImpl = async () =>
      jsonResponse(200, {
        data: [
          { index: 0, embedding: vector(0.1) },
          { index: 1, embedding: vector(0.2, 768) },
        ],
        usage: { total_tokens: 6 },
      });
    const result = await embedTexts(["a", "b"], options(fetchImpl as typeof fetch));
    expect(result.ok).toBe(false);
    expect("vectors" in result).toBe(false);
  });

  it("a count mismatch returns malformed", async () => {
    const fetchImpl = async () => jsonResponse(200, { data: [{ index: 0, embedding: vector(0.1) }] });
    const result = await embedTexts(["a", "b"], options(fetchImpl as typeof fetch));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.kind).toBe("malformed");
  });

  it("other HTTP errors return http with the status and no key in the message", async () => {
    const fetchImpl = async () => jsonResponse(401, { error: { message: `bad key ${KEY}` } });
    const result = await embedTexts(["lamp"], options(fetchImpl as typeof fetch));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.kind).toBe("http");
    expect(result.error.status).toBe(401);
    expect(JSON.stringify(result)).not.toContain(KEY);
  });

  it("input over the token limit is refused before any request is sent", async () => {
    let called = false;
    const fetchImpl = async () => {
      called = true;
      return jsonResponse(200, { data: [] });
    };
    const result = await embedTexts(["x".repeat(400)], options(fetchImpl as typeof fetch, { maxInputTokens: 50 }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.kind).toBe("input_too_large");
    expect(called).toBe(false);
  });

  it("empty input is refused before any request is sent", async () => {
    let called = false;
    const fetchImpl = async () => {
      called = true;
      return jsonResponse(200, { data: [] });
    };
    const result = await embedTexts(["   "], options(fetchImpl as typeof fetch));
    expect(result.ok).toBe(false);
    expect(called).toBe(false);
  });
});
