// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { isDeepStrictEqual } from "node:util";
import { embedRemote, checkEmbeddingInputs, type EmbeddingProvider } from "../ingestion/embeddings.ts";
import { searchVectors, type SearchRecords, type VectorMatch } from "./vector-search.ts";

export const questionConfiguration = 1;
export type QueryOptions = {
  sources?: readonly ("scripture" | "byu_speech")[];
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
