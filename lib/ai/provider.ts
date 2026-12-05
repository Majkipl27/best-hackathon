import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";

import { serverEnv } from "@/lib/env";

/**
 * The only place that talks to a model (PROJECT.md §8, §20). Callers ask for structured
 * output against a zod schema and get typed data back, or an AiUnavailableError, on which
 * they switch to their no-AI fallback. No key → getAiProvider() returns null and every
 * caller runs on fallbacks (the demo must survive without a key, M8).
 *
 * Swappable: the pitch mentions EU-hosted / local models (decision #22); a new provider
 * only has to implement AiProvider.
 */

export type ModelTier = "interview" | "fast";

export const MODELS: Record<ModelTier, string> = {
  /** Senior interview and turning it into announcements. */
  interview: "claude-sonnet-5-5",
  /** Short calls: custom announcement parsing, drafted first message. */
  fast: "claude-haiku-5-5",
};

/** Latency guard (§8): after this the senior gets the fallback, never a spinner. */
export const AI_TIMEOUT_MS = 8_000;

export interface StructuredRequest<S extends z.ZodType> {
  tier: ModelTier;
  system: string;
  /** Conversation so far; must start with a user message. */
  messages: { role: "user" | "assistant"; content: string }[];
  schema: S;
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
  timeoutMs?: number;
}

export interface AiProvider {
  readonly name: string;
  structured<S extends z.ZodType>(req: StructuredRequest<S>): Promise<z.output<S>>;
}

/** Any reason the model gave no usable answer: timeout, network, refusal, unparsable output. */
export class AiUnavailableError extends Error {
  constructor(
    readonly reason: "timeout" | "refusal" | "invalid_output" | "api_error",
    message?: string,
  ) {
    super(message ?? reason);
  }
}

class AnthropicProvider implements AiProvider {
  readonly name = "anthropic";
  private readonly client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async structured<S extends z.ZodType>(req: StructuredRequest<S>): Promise<z.output<S>> {
    let response;
    try {
      response = await this.client.messages.parse(
        {
          model: MODELS[req.tier],
          max_tokens: req.maxTokens ?? 4_000,
          system: req.system,
          messages: req.messages,
          output_config: {
            format: zodOutputFormat(req.schema),
            effort: req.effort ?? (req.tier === "fast" ? "low" : "medium"),
          },
        },
        // One attempt only: a retry would blow the 8 s budget; the caller falls back instead.
        { timeout: req.timeoutMs ?? AI_TIMEOUT_MS, maxRetries: 0 },
      );
    } catch (err) {
      if (err instanceof Anthropic.APIConnectionTimeoutError) {
        throw new AiUnavailableError("timeout");
      }
      if (err instanceof Anthropic.APIError) {
        throw new AiUnavailableError("api_error", `${err.status ?? "?"} ${err.message}`);
      }
      throw new AiUnavailableError("invalid_output", String(err));
    }
    if (response.stop_reason === "refusal") throw new AiUnavailableError("refusal");
    if (response.parsed_output == null) throw new AiUnavailableError("invalid_output");
    return response.parsed_output as z.output<S>;
  }
}

let override: AiProvider | null | undefined;
let cached: AiProvider | null | undefined;

/** The configured provider, or null when no key is set (→ fallbacks). */
export function getAiProvider(): AiProvider | null {
  if (override !== undefined) return override;
  if (cached === undefined) {
    const key = serverEnv().ANTHROPIC_API_KEY;
    cached = key ? new AnthropicProvider(key) : null;
  }
  return cached;
}

/** Tests only: force a fake provider (or null = no key). Pass undefined to reset. */
export function setAiProviderForTests(p: AiProvider | null | undefined) {
  override = p;
}

/**
 * After a timeout or API/network error, skip the model for a short while so a dead network
 * costs the senior one 8 s wait, not 8 s on every turn. Refusals don't trip it.
 */
const BREAKER_MS = 60_000;
let skipUntil = 0;

/**
 * Run a structured call; null when there is no provider or the call failed for any reason.
 * Failures are logged (without the senior's text) so the demo operator can see them.
 */
export async function tryStructured<S extends z.ZodType>(
  req: StructuredRequest<S>,
  label: string,
): Promise<z.output<S> | null> {
  const provider = getAiProvider();
  if (!provider) return null;
  if (Date.now() < skipUntil) return null;
  try {
    return await provider.structured(req);
  } catch (err) {
    const reason = err instanceof AiUnavailableError ? err.reason : "unknown";
    if (reason === "timeout" || reason === "api_error") skipUntil = Date.now() + BREAKER_MS;
    console.warn(`[ai] ${label}: falling back (${reason})`);
    return null;
  }
}

/** Tests only. */
export function resetAiBreakerForTests() {
  skipUntil = 0;
}
