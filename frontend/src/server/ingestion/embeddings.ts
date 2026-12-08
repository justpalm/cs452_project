// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { Tiktoken } from "js-tiktoken/lite";
import cl100kBase from "js-tiktoken/ranks/cl100k_base";
import { embeddingConfigurations } from "./registry.ts";

export type EmbeddingConfiguration = (typeof embeddingConfigurations)[keyof typeof embeddingConfigurations];
export type EmbeddingRequest = Readonly<{
  configuration: EmbeddingConfiguration;
  input: readonly string[];
}>;

/** Adapters return indexed entries, not an implicitly ordered vector array.
 * Response is unknown deliberately: validate external data at the boundary.
 */
export interface EmbeddingProvider {
  readonly execution: "offline-fake" | "remote";
  embed(request: EmbeddingRequest): Promise<unknown>;
}

const tokenizer = new Tiktoken(cl100kBase);

export function embeddingConfiguration(id: number): EmbeddingConfiguration {
  if (!Number.isSafeInteger(id) || !Object.hasOwn(embeddingConfigurations, id)) {
    throw new RangeError("Unknown embedding configuration ID");
  }
  return embeddingConfigurations[id as keyof typeof embeddingConfigurations];
}

/** Count the exact passage, without labels, normalization, trimming or special tokens. */
export function countEmbeddingTokens(text: string): number {
  if (typeof text !== "string" || !text.trim()) throw new RangeError("Empty embedding input");
  // Treat special-token spellings as ordinary source text, never control tokens.
  return tokenizer.encode(text, [], []).length;
}

export function checkEmbeddingInputs(input: readonly string[], configurationId: number): number[] {
  const configuration = embeddingConfiguration(configurationId);
  if (!Array.isArray(input) || input.length === 0) throw new RangeError("Expected embedding inputs");
  return Array.from(input, (text, index) => {
    const count = countEmbeddingTokens(text);
    if (count > configuration.maxInputTokens) {
      throw new RangeError(`Embedding input ${index} exceeds ${configuration.maxInputTokens} tokens; preserve whole source units`);
    }
    return count;
  });
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** All-or-nothing, in-memory rehearsal. No real adapter, I/O, retries or persistence. */
export async function embedOffline(input: readonly string[], configurationId: number, provider: EmbeddingProvider) {
  if (provider.execution !== "offline-fake") throw new RangeError("Offline embedding requires an explicitly fake provider");
  const { configurationId: id, tokenCounts, vectors } = await embedValidated(input, configurationId, provider);
  return { execution: "offline-fake" as const, configurationId: id, tokenCounts, vectors };
}

async function embedValidated(input: readonly string[], configurationId: number, provider: EmbeddingProvider) {
  const configuration = embeddingConfiguration(configurationId);
  const exactInput = Object.freeze(Array.from(input));
  const tokenCounts = checkEmbeddingInputs(exactInput, configurationId);
  // Provider failures propagate; never return accumulated successful entries.
  const response = await provider.embed(Object.freeze({ configuration, input: exactInput }));
  if (!object(response) || !Array.isArray(response.data) || response.data.length !== exactInput.length) {
    throw new RangeError("Embedding response count does not match input count");
  }
  const vectors: number[][] = new Array(exactInput.length);
  const seen = new Set<number>();
  for (const entry of response.data) {
    if (!object(entry) || typeof entry.index !== "number" || !Number.isSafeInteger(entry.index) ||
        entry.index < 0 || entry.index >= exactInput.length || seen.has(entry.index)) {
      throw new RangeError("Embedding response requires unique in-range integer indices");
    }
    const vector = entry.embedding;
    if (!Array.isArray(vector) || vector.length !== configuration.dimensions ||
        Array.from(vector).some((value) => typeof value !== "number" || !Number.isFinite(value))) {
      throw new RangeError(`Embedding response requires ${configuration.dimensions} finite numeric dimensions`);
    }
    seen.add(entry.index);
    vectors[entry.index] = [...vector];
  }
  return { configurationId, tokenCounts, vectors, response };
}

/** Explicit paid-provider path; shares the exact same input/vector validation as rehearsal. */
export async function embedRemote(input: readonly string[], configurationId: number, provider: EmbeddingProvider) {
  if (provider.execution !== "remote") throw new RangeError("Real embeddings require a remote provider, never fake vectors");
  const { response, ...result } = await embedValidated(input, configurationId, provider);
  const configuration = embeddingConfiguration(configurationId);
  if (!object(response) || response.model !== configuration.model || !object(response.usage) ||
      !Number.isSafeInteger(response.usage.prompt_tokens) || (response.usage.prompt_tokens as number) < 0 ||
      response.usage.total_tokens !== response.usage.prompt_tokens) {
    throw new RangeError("Embedding response model or usage does not match the request");
  }
  return { execution: "remote" as const, ...result, model: configuration.model,
    usage: { prompt_tokens: response.usage.prompt_tokens as number, total_tokens: response.usage.total_tokens as number } };
}
