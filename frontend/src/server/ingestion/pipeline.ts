// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import type { ChunkingStrategy, RecordIdentity, SourceParser } from "./types.ts";
import { parsers, chunkers, embeddingConfigurations } from "./registry.ts";
import { checkSourceUnits, checkChunkDrafts } from "./units.ts";
import { checkPublication, buildIngestionRecords } from "./records.ts";
import { checkEmbeddingInputs, embedOffline, embedRemote } from "./embeddings.ts";
import type { EmbeddingProvider } from "./embeddings.ts";

function registered(registry: object, id: number): void {
  if (!Number.isSafeInteger(id) || id < 1 || !Object.hasOwn(registry, id)) {
    throw new RangeError("Unknown processing configuration ID");
  }
}

type IngestionOptions<Input> = {
  parser: SourceParser<Input>;
  input: Input;
  chunker: ChunkingStrategy;
  embeddingModel: number;
  identity: RecordIdentity;
};

/** Transient plan, allowing all sources to be preflighted before any paid calls. */
export async function prepareEmbeddingInputs<Input>(options: IngestionOptions<Input>) {
  const { parser, chunker, embeddingModel, identity } = options;
  registered(parsers, parser.version);
  registered(chunkers, chunker.version);
  registered(embeddingConfigurations, embeddingModel);
  const policy = (chunkers as Record<number, { source: string; separator: string }>)[chunker.version];
  if (policy.source !== chunker.publicationType || policy.separator !== chunker.separator) {
    throw new RangeError("Chunking strategy does not match its registered configuration");
  }
  const parsed = await parser.parse(options.input);
  if (parsed.publication.publication_type !== chunker.publicationType) {
    throw new RangeError("Publication and chunking strategy do not match");
  }
  checkPublication(parsed.publication);
  checkSourceUnits(parsed.units, parsed.expectedUnitCount);
  // A strategy must not mutate the parser's result or silently repair it.
  const units = Object.freeze(parsed.units.map((unit) => Object.freeze({ ...unit })));
  const drafts = chunker.chunk(units);
  checkChunkDrafts(units, drafts, chunker.separator);
  const input = Object.freeze(drafts.map((draft) => draft.text));
  const tokenCounts = checkEmbeddingInputs(input, embeddingModel);
  const records = buildIngestionRecords(parsed.publication, drafts,
    { parser: parser.version, chunker: chunker.version, embedding: embeddingModel }, identity);
  return { records, input, tokenCounts, embeddingModel };
}

/** Offline preparation: preserve existing ERD records and null sample embeddings. */
export async function prepareIngestion<Input>(options: IngestionOptions<Input>) {
  return (await prepareEmbeddingInputs(options)).records;
}

/** Explicit rehearsal API: fake vectors are separate from persistable ERD records. */
export async function prepareOfflineEmbeddings<Input>(options: IngestionOptions<Input> & {
  provider: EmbeddingProvider;
}) {
  if (options.provider.execution !== "offline-fake") throw new RangeError("Offline embedding requires an explicitly fake provider");
  const { records, input } = await prepareEmbeddingInputs(options);
  const rehearsal = await embedOffline(input, options.embeddingModel, options.provider);
  return { records, rehearsal: { ...rehearsal,
    chunkIds: records.content_chunks.map((chunk) => chunk.id) } };
}

/** Only the real-provider path can fill the ERD embedding field. No persistence here. */
export async function embedPreparedIngestion(
  plan: Awaited<ReturnType<typeof prepareEmbeddingInputs>>,
  provider: EmbeddingProvider,
) {
  const result = await embedRemote(plan.input, plan.embeddingModel, provider);
  return {
    records: { publications: plan.records.publications,
      content_chunks: plan.records.content_chunks.map((chunk, index) => ({ ...chunk, embedding: result.vectors[index] })) },
    receipt: { configurationId: result.configurationId, model: result.model, usage: result.usage,
      chunks: result.vectors.length, locallyCountedTokens: result.tokenCounts.reduce((sum, count) => sum + count, 0) },
  };
}
