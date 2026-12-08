// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import type { ChunkingStrategy, RecordIdentity, SourceParser } from "./types.ts";
import { parsers, chunkers, embeddingConfigurations } from "./registry.ts";
import { checkSourceUnits, checkChunkDrafts } from "./units.ts";
import { checkPublication, buildIngestionRecords } from "./records.ts";

function registered(registry: object, id: number): void {
  if (!Number.isSafeInteger(id) || id < 1 || !Object.hasOwn(registry, id)) {
    throw new RangeError("Unknown processing configuration ID");
  }
}

/** Offline preparation only: parser -> checks -> injected chunker -> checks -> ERD records. */
export async function prepareIngestion<Input>(options: {
  parser: SourceParser<Input>;
  input: Input;
  chunker: ChunkingStrategy;
  embeddingModel: number;
  identity: RecordIdentity;
}) {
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
  return buildIngestionRecords(parsed.publication, drafts,
    { parser: parser.version, chunker: chunker.version, embedding: embeddingModel }, identity);
}
