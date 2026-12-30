// OpenAI Embeddings client (step 20). Uses fetch so it runs on Oxygen. Runs on the server only:
// the API key is passed in by the caller and is never logged or put in an error message.
// On any failure it returns no vectors, so a caller can never write a partial or wrong-size result.

import { ISKRA_EMBEDDING_DIMENSIONS, ISKRA_EMBEDDING_MODEL } from "./iskra-index-version";

export const OPENAI_EMBEDDINGS_URL = "https://api.openai.com/v1/embeddings";
export const DEFAULT_EMBEDDING_TIMEOUT_MS = 10_000;
/** Matches AI_MAX_INPUT_TOKENS in .env. Estimated locally before any request is sent. */
export const DEFAULT_MAX_INPUT_TOKENS = 6000;

export type EmbeddingErrorKind =
  | "timeout"
  | "rate_limited"
  | "http"
  | "malformed"
  | "dimensions"
  | "input_too_large"
  | "invalid_input";

export type EmbeddingError = {
  kind: EmbeddingErrorKind;
  /** HTTP status, when the API responded. */
  status?: number;
  /** Fixed text, safe to log. Never contains the key, the request body, or the response body. */
  message: string;
};

export type EmbeddingResult =
  | { ok: true; vectors: number[][]; totalTokens: number }
  | { ok: false; error: EmbeddingError };

export type EmbedOptions = {
  apiKey: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  maxInputTokens?: number;
  model?: string;
  endpoint?: string;
};

/** Rough token estimate (about 4 characters per token). Used only to refuse oversized input early. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

function fail(kind: EmbeddingErrorKind, message: string, status?: number): EmbeddingResult {
  return { ok: false, error: status === undefined ? { kind, message } : { kind, status, message } };
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError");
}

type ParsedBody = { data: { index: number; embedding: number[] }[]; usage?: { total_tokens?: number } };

function parseBody(body: unknown): ParsedBody | null {
  if (typeof body !== "object" || body === null) return null;
  const data = (body as { data?: unknown }).data;
  if (!Array.isArray(data)) return null;
  const items: { index: number; embedding: number[] }[] = [];
  for (const item of data) {
    if (typeof item !== "object" || item === null) return null;
    const { index, embedding } = item as { index?: unknown; embedding?: unknown };
    if (typeof index !== "number" || !Number.isInteger(index)) return null;
    if (!Array.isArray(embedding) || !embedding.every((n) => typeof n === "number" && Number.isFinite(n))) return null;
    items.push({ index, embedding: embedding as number[] });
  }
  const usage = (body as { usage?: { total_tokens?: unknown } }).usage;
  const total = usage && typeof usage.total_tokens === "number" ? usage.total_tokens : undefined;
  return { data: items, usage: total === undefined ? undefined : { total_tokens: total } };
}

/**
 * Embeds the given texts with text-embedding-3-small at 1536 dimensions. Returns vectors in input
 * order, or an error with no vectors. Makes at most one request; it does not retry.
 */
export async function embedTexts(inputs: readonly string[], options: EmbedOptions): Promise<EmbeddingResult> {
  if (inputs.length === 0 || inputs.some((text) => text.trim() === "")) {
    return fail("invalid_input", "Every input must be non-empty text.");
  }
  const maxInputTokens = options.maxInputTokens ?? DEFAULT_MAX_INPUT_TOKENS;
  const estimated = inputs.reduce((sum, text) => sum + estimateTokens(text), 0);
  if (estimated > maxInputTokens) {
    return fail("input_too_large", `Estimated ${estimated} tokens exceeds the limit of ${maxInputTokens}.`);
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_EMBEDDING_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let response: Response;
    try {
      response = await fetchImpl(options.endpoint ?? OPENAI_EMBEDDINGS_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${options.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: options.model ?? ISKRA_EMBEDDING_MODEL,
          input: inputs,
          dimensions: ISKRA_EMBEDDING_DIMENSIONS,
          encoding_format: "float",
        }),
        signal: controller.signal,
      });
    } catch (error) {
      if (isAbortError(error)) return fail("timeout", `No response within ${timeoutMs} ms.`);
      return fail("http", "Network error calling the embeddings API.");
    }

    if (response.status === 429) {
      return fail("rate_limited", "The embeddings API rate limit was reached. Nothing was written.", 429);
    }
    if (!response.ok) {
      return fail("http", `The embeddings API returned HTTP ${response.status}.`, response.status);
    }

    let json: unknown;
    try {
      json = await response.json();
    } catch (error) {
      if (isAbortError(error)) return fail("timeout", `No complete response within ${timeoutMs} ms.`);
      return fail("malformed", "The embeddings API response was not valid JSON.");
    }

    const parsed = parseBody(json);
    if (!parsed) return fail("malformed", "The embeddings API response has an unexpected shape.");
    if (parsed.data.length !== inputs.length) {
      return fail("malformed", `Expected ${inputs.length} embeddings, received ${parsed.data.length}.`);
    }

    const sorted = [...parsed.data].sort((a, b) => a.index - b.index);
    for (let i = 0; i < sorted.length; i++) {
      if (sorted[i].index !== i) return fail("malformed", "The embeddings API returned duplicate or missing indexes.");
    }
    for (const item of sorted) {
      if (item.embedding.length !== ISKRA_EMBEDDING_DIMENSIONS) {
        return fail(
          "dimensions",
          `Expected ${ISKRA_EMBEDDING_DIMENSIONS} dimensions, received ${item.embedding.length}. Nothing was written.`,
        );
      }
    }

    return {
      ok: true,
      vectors: sorted.map((item) => item.embedding),
      totalTokens: parsed.usage?.total_tokens ?? 0,
    };
  } finally {
    clearTimeout(timer);
  }
}
