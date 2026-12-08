// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import type { EmbeddingProvider, EmbeddingRequest } from "./embeddings.ts";
import { countEmbeddingTokens } from "./embeddings.ts";

/** Fixed HTTPS destination, no credential discovery, redirects or automatic retries. */
export function createOpenAIEmbeddingProvider(apiKey: string, transport: typeof fetch = fetch): EmbeddingProvider {
  if (typeof apiKey !== "string" || !apiKey.trim() || /\s/.test(apiKey)) {
    throw new Error("Configure OPENAI_API_KEY locally before running the paid sample");
  }
  return {
    execution: "remote",
    async embed({ configuration, input }: EmbeddingRequest) {
      if (configuration.provider !== "OpenAI" || configuration.model !== "text-embedding-3-small" ||
          configuration.dimensions !== 1536 || configuration.encoding_format !== "float") {
        throw new RangeError("Unsupported OpenAI embedding configuration");
      }
      const counts = Array.from(input, countEmbeddingTokens);
      if (!input.length || input.length > 2048 || counts.some((count) => count > configuration.maxInputTokens) ||
          counts.reduce((sum, count) => sum + count, 0) > 300000) {
        throw new RangeError("Embedding request exceeds configured or OpenAI batch limits");
      }
      try {
        const response = await transport("https://api.openai.com/v1/embeddings", {
          method: "POST", redirect: "error", signal: AbortSignal.timeout(60000),
          headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({ model: configuration.model, input,
            dimensions: configuration.dimensions, encoding_format: configuration.encoding_format }),
        });
        // Never log provider bodies/errors: they may echo request text or credentials.
        if (!response.ok) throw new Error(`OpenAI embedding request failed (HTTP ${response.status}); no automatic retry`);
        return await response.json();
      } catch (error) {
        if (error instanceof Error && /^OpenAI embedding request failed \(HTTP \d{3}\); no automatic retry$/.test(error.message)) {
          throw error;
        }
        throw new Error("OpenAI embedding transport/JSON failure; outcome may be uncertain, no automatic retry");
      }
    },
  };
}
