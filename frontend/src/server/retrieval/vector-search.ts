// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import type { buildIngestionRecords } from "../ingestion/records.ts";
import { checkPublication } from "../ingestion/records.ts";
import { embeddingConfiguration } from "../ingestion/embeddings.ts";

type PreparedRecords = ReturnType<typeof buildIngestionRecords>;
export type Publication = PreparedRecords["publications"][number];
export type StoredChunk = Omit<PreparedRecords["content_chunks"][number], "embedding" | "retired_at"> & {
  embedding: readonly number[] | null;
  retired_at: string | null;
};
export type SearchRecords = { publications: readonly Publication[]; content_chunks: readonly StoredChunk[] };
export type VectorMatch = {
  publication: Publication;
  chunk: Omit<StoredChunk, "embedding">;
  similarity: number;
};
type Source = Publication["publication_type"];

function normalized(vector: readonly number[], dimensions: number): number[] {
  if (!Array.isArray(vector) || vector.length !== dimensions ||
      Array.from(vector).some((n) => typeof n !== "number" || !Number.isFinite(n))) {
    throw new RangeError(`Expected ${dimensions} finite vector coordinates`);
  }
  // Scale before summing squares to avoid overflow/underflow for finite inputs.
  let scale = 0;
  for (const n of vector) scale = Math.max(scale, Math.abs(n));
  if (scale === 0) throw new RangeError("A zero vector has no cosine similarity");
  const scaled = vector.map((n) => n / scale);
  const norm = Math.sqrt(scaled.reduce((sum, n) => sum + n * n, 0));
  return scaled.map((n) => n / norm);
}

/** Exact local baseline. Caller supplies a query vector, never an API key or prompt.
 * Configuration IDs 1/2 share a vector space despite different passage chunking.
 * No I/O, database access, provider calls, mutation or returned embedding payloads.
 */
export function searchVectors(records: SearchRecords, query: {
  embedding: readonly number[];
  configurationId: number;
  sources?: readonly Source[];
  limit?: number;
  minSimilarity?: number;
}): VectorMatch[] {
  const config = embeddingConfiguration(query.configurationId);
  const input = normalized(query.embedding, config.dimensions);
  const limit = query.limit ?? 5;
  const minimum = query.minSimilarity ?? -1;
  const sources = query.sources ?? ["scripture", "byu_speech"];
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 20 ||
      !Number.isFinite(minimum) || minimum < -1 || minimum > 1 ||
      !Array.isArray(sources) || sources.some((s) => s !== "scripture" && s !== "byu_speech" && s !== "church_publication")) {
    throw new RangeError("Invalid retrieval limit, similarity cutoff or source filter");
  }
  const publications = new Map<string, Publication>();
  for (const publication of records.publications) {
    checkPublication(publication);
    if (publications.has(publication.id)) throw new RangeError("Duplicate publication ID");
    publications.set(publication.id, publication);
  }
  const ids = new Set<string>();
  const matches: VectorMatch[] = [];
  for (const chunk of records.content_chunks) {
    if (ids.has(chunk.id)) throw new RangeError("Duplicate chunk ID");
    ids.add(chunk.id);
    const publication = publications.get(chunk.publication_id);
    if (!publication) throw new RangeError("Chunk publication is missing");
    if (chunk.retired_at !== null || chunk.embedding === null || !sources.includes(publication.publication_type)) continue;
    const storedConfig = embeddingConfiguration(chunk.embedding_model);
    if (storedConfig.provider !== config.provider || storedConfig.model !== config.model ||
        storedConfig.dimensions !== config.dimensions || storedConfig.encoding_format !== config.encoding_format ||
        storedConfig.revision !== config.revision) continue;
    const stored = normalized(chunk.embedding, config.dimensions);
    const similarity = Math.max(-1, Math.min(1, stored.reduce((sum, n, i) => sum + n * input[i], 0)));
    if (similarity < minimum) continue;
    // Copy metadata so callers cannot alter the retained records via a match.
    matches.push({ publication: { ...publication }, chunk: {
      id: chunk.id, publication_id: chunk.publication_id,
      start_unit: chunk.start_unit, end_unit: chunk.end_unit,
      start_anchor: chunk.start_anchor, end_anchor: chunk.end_anchor,
      content_hash: chunk.content_hash, parser_version: chunk.parser_version,
      chunking_version: chunk.chunking_version, embedding_model: chunk.embedding_model,
      created_at: chunk.created_at, retired_at: chunk.retired_at,
    }, similarity });
  }
  return matches.sort((a, b) => b.similarity - a.similarity ||
    (a.chunk.id < b.chunk.id ? -1 : a.chunk.id > b.chunk.id ? 1 : 0)).slice(0, limit);
}
