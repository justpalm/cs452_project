// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { isDeepStrictEqual } from "node:util";
import { embedRemote, checkEmbeddingInputs, type EmbeddingProvider } from "../ingestion/embeddings.ts";
import { checkPublication } from "../ingestion/records.ts";
import { searchVectors, type Publication, type SearchRecords, type VectorMatch } from "./vector-search.ts";

export const questionConfiguration = 1;
export type QueryOptions = {
  sources?: readonly ("scripture" | "byu_speech" | "church_publication")[];
  limit?: number;
  minSimilarity?: number;
};

export function checkQuestion(question: string): void {
  if (typeof question !== "string" || !question.trim() || question.length > 2000) {
    throw new RangeError("Question must contain 1-2000 characters and not be blank");
  }
  checkEmbeddingInputs([question], questionConfiguration);
}

/** Exact question string; no prompts, passage re-embedding, retries or persistence. */
export async function embedQuestions(questions: readonly string[], provider: EmbeddingProvider) {
  if (!Array.isArray(questions) || questions.length < 1 || questions.length > 10) {
    throw new RangeError("Expected 1-10 questions per bounded run");
  }
  Array.from(questions, checkQuestion);
  const result = await embedRemote(questions, questionConfiguration, provider);
  // A finite all-zero provider vector has no cosine direction; reject before DB.
  for (const embedding of result.vectors) searchVectors({ publications: [], content_chunks: [] }, {
    embedding, configurationId: questionConfiguration,
  });
  return result;
}

/** Fixed function call over strictly checked numeric/enum values, no raw SQL input.
 * CLI transport lacks bind parameters; PostgreSQL function parameters are typed.
 */
export function sampleSearchSql(embedding: readonly number[], options: QueryOptions = {}): string {
  searchVectors({ publications: [], content_chunks: [] }, {
    embedding, configurationId: questionConfiguration, ...options,
  });
  // Require pgvector's float32 representation to remain finite and nonzero.
  const vector = embedding.map(Math.fround);
  if (vector.some((n) => !Number.isFinite(n)) || !vector.some((n) => n !== 0)) {
    throw new RangeError("Query vector is not representable in pgvector");
  }
  const sources = options.sources ?? ["scripture", "byu_speech"];
  return `begin read only;
set local statement_timeout = '10s';
set local role service_role;
select * from public.search_sample_chunks('${JSON.stringify(vector)}'::extensions.vector,
  ${questionConfiguration}, array[${sources.map((s) => `'${s}'`).join(",")}]::text[],
  ${options.limit ?? 5}, ${options.minSimilarity ?? -1});
commit;\n`;
}

/** Bounded sample guard: hosted results must agree with the retained corpus and
 * local exact baseline. Database timestamps are normalized before comparison.
 * This prevents silently resolving changed/foreign hosted records as local text.
 */
export function checkHostedMatches(rows: unknown, records: SearchRecords,
  embedding: readonly number[], options: QueryOptions = {}): VectorMatch[] {
  const expected = searchVectors(records, { embedding, configurationId: questionConfiguration, ...options });
  if (!Array.isArray(rows) || rows.length !== expected.length) throw new Error("Hosted search result count mismatch");
  const normalize = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(normalize);
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, entry]) =>
      [key, (key === "created_at" || key === "retired_at") && typeof entry === "string"
        ? new Date(entry).toISOString() : normalize(entry)]));
    return value;
  };
  for (const [i, row] of rows.entries()) {
    const match = expected[i];
    if (!row || !isDeepStrictEqual(Object.keys(row).sort(), ["chunk", "publication", "similarity"]) ||
        !isDeepStrictEqual(normalize(row.publication), normalize(match.publication)) ||
        !isDeepStrictEqual(normalize(row.chunk), normalize(match.chunk)) ||
        typeof row.similarity !== "number" || !Number.isFinite(row.similarity) ||
        Math.abs(row.similarity - match.similarity) > 0.000002) throw new Error("Hosted search differs from retained sample");
  }
  return expected.map((match, i) => ({ ...match, similarity: rows[i].similarity }));
}

const publicationFields = [
  "id", "title", "publication_type", "author", "source_url", "fetch_url", "language",
  "edition", "scripture_type", "scripture_book", "scripture_chapter_or_section",
  "speech_date", "created_at",
];
const chunkFields = [
  "id", "publication_id", "start_unit", "end_unit", "start_anchor", "end_anchor",
  "content_hash", "parser_version", "chunking_version", "embedding_model", "created_at", "retired_at",
];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type SourceType = "scripture" | "byu_speech" | "church_publication";

function exactFields(value: unknown, fields: readonly string[]): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value) &&
    isDeepStrictEqual(Object.keys(value).sort(), [...fields].sort());
}

function validTimestamp(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

/** Validate full-corpus RPC rows before source/hash resolution; no local vector copy is required. */
export function validateHostedMatches(rows: unknown, options: QueryOptions = {}): VectorMatch[] {
  const sources = options.sources ?? ["scripture", "byu_speech"];
  const limit = options.limit ?? 5;
  const minimum = options.minSimilarity ?? -1;
  if (!Array.isArray(sources) || !sources.length ||
      sources.some((source) => source !== "scripture" && source !== "byu_speech" && source !== "church_publication") ||
      new Set(sources).size !== sources.length ||
      !Number.isSafeInteger(limit) || limit < 1 || limit > 20 ||
      !Number.isFinite(minimum) || minimum < -1 || minimum > 1) {
    throw new RangeError("Invalid hosted search filters");
  }
  if (!Array.isArray(rows) || rows.length > limit) throw new Error("Hosted search returned an invalid result count");
  const ids = new Set<string>();
  const matches: VectorMatch[] = [];
  let previous: VectorMatch | null = null;
  for (const row of rows) {
    if (!exactFields(row, ["publication", "chunk", "similarity"]) ||
        !exactFields(row.publication, publicationFields) ||
        !exactFields(row.chunk, chunkFields)) throw new Error("Hosted search returned an invalid record shape");
    const publication = row.publication;
    const chunk = row.chunk;
    if (typeof publication.id !== "string" || !uuid.test(publication.id) ||
        !validTimestamp(publication.created_at) ||
        typeof chunk.id !== "string" || !uuid.test(chunk.id) ||
        typeof chunk.publication_id !== "string" || chunk.publication_id !== publication.id ||
        !Number.isSafeInteger(chunk.start_unit) || (chunk.start_unit as number) < 1 ||
        !Number.isSafeInteger(chunk.end_unit) || (chunk.end_unit as number) < (chunk.start_unit as number) ||
        (chunk.start_anchor !== null && typeof chunk.start_anchor !== "string") ||
        (chunk.end_anchor !== null && typeof chunk.end_anchor !== "string") ||
        typeof chunk.content_hash !== "string" || !/^[0-9a-f]{64}$/.test(chunk.content_hash) ||
        ![1, 2, 3, 4, 5, 6, 7, 8, 9].includes(chunk.parser_version as number) ||
        ![1, 2, 3, 4, 5, 6, 7].includes(chunk.chunking_version as number) ||
        ![1, 2, 3, 4, 5, 6, 7].includes(chunk.embedding_model as number) ||
        !validTimestamp(chunk.created_at) || chunk.retired_at !== null ||
        typeof row.similarity !== "number" || !Number.isFinite(row.similarity) ||
        row.similarity < minimum || row.similarity < -1 || row.similarity > 1) {
      throw new Error("Hosted search returned invalid publication or chunk metadata");
    }
    if (typeof publication.publication_type !== "string" || !sources.includes(publication.publication_type as SourceType)) {
      throw new Error("Hosted search returned an out-of-scope publication");
    }
    checkPublication(publication as Publication);
    if (ids.has(chunk.id)) throw new Error("Hosted search returned a duplicate chunk");
    ids.add(chunk.id);
    const match = {
      publication: publication as Publication,
      chunk: chunk as VectorMatch["chunk"],
      similarity: row.similarity,
    };
    if (previous && (match.similarity > previous.similarity ||
        (match.similarity === previous.similarity && match.chunk.id < previous.chunk.id))) {
      throw new Error("Hosted search results are not correctly ordered");
    }
    matches.push(match);
    previous = match;
  }
  return matches;
}
