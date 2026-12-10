// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { createServiceDatabaseClient } from "../db/service-client.ts";
import { createOpenAIEmbeddingProvider } from "../ingestion/openai-embeddings.ts";
import {
  embedQuestions,
  checkQuestion,
  questionConfiguration,
} from "./question-search.ts";
import {
  readCatalog,
  resolveCatalogPassage,
  validateMatches,
  type SourceType,
} from "../ingestion/corpus.ts";
export type SourceFilter = SourceType;
export type ResolvedPassage = ReturnType<typeof resolveCatalogPassage>;

const stopWords = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "can",
  "did",
  "do",
  "does",
  "for",
  "from",
  "how",
  "i",
  "in",
  "is",
  "it",
  "me",
  "of",
  "on",
  "or",
  "should",
  "that",
  "the",
  "to",
  "what",
  "when",
  "while",
  "with",
]);
const root = process.cwd().endsWith("frontend")
  ? join(process.cwd(), "..")
  : process.cwd();

function exactTokens(text: string): string[] {
  return (
    text
      .toLowerCase()
      .match(/[a-z0-9]+(?:'[a-z0-9]+)?/g)
      ?.filter((word) => word.length > 2 && !stopWords.has(word)) ?? []
  );
}

function lexicalScore(query: string, text: string): number {
  const terms = new Set(exactTokens(query));
  if (!terms.size) return 0;
  const words = exactTokens(text);
  let hits = 0;
  for (const term of terms) if (words.includes(term)) hits++;
  let score = hits / terms.size;
  const loweredQuery = query.toLowerCase();
  const loweredText = text.toLowerCase();
  if (loweredQuery.includes("heart") && loweredText.includes("heart"))
    score += 0.2;
  if (loweredQuery.includes("christ") && loweredText.includes("christ"))
    score += 0.1;
  return Math.min(1, score);
}

async function findCachedQueryVector(
  question: string,
): Promise<number[] | null> {
  const folder = join(root, "data", "retrieval");
  let names: string[];
  try {
    names = await readdir(folder);
  } catch {
    return null;
  }
  for (const name of names) {
    if (!name.startsWith("queries-") || !name.endsWith(".json")) continue;
    try {
      const artifact = JSON.parse(await readFile(join(folder, name), "utf8"));
      const index = artifact.questions?.indexOf(question);
      if (!Array.isArray(artifact.questions) || index < 0) continue;
      const result = artifact.result;
      if (
        result?.configurationId !== questionConfiguration ||
        result.execution !== "remote" ||
        result.model !== "text-embedding-3-small" ||
        !Array.isArray(result.vectors?.[index])
      )
        continue;
      return result.vectors[index];
    } catch {
      continue;
    }
  }
  return null;
}

async function embedApplicationQuestion(question: string): Promise<number[]> {
  const cached = await findCachedQueryVector(question);
  if (cached) return cached;
  const key = process.env.OPENAI_API_KEY;
  if (!key)
    throw new Error("Configure OPENAI_API_KEY locally for new questions");
  const result = await embedQuestions(
    [question],
    createOpenAIEmbeddingProvider(key),
  );
  return result.vectors[0];
}

export async function retrieveApplicationPassages(
  question: string,
  sources: readonly SourceFilter[],
  history: readonly string[] = [],
) {
  checkQuestion(question);
  if (
    !Array.isArray(sources) ||
    !sources.length ||
    sources.length > 3 ||
    new Set(sources).size !== sources.length ||
    sources.some(
      (source) =>
        source !== "scripture" &&
        source !== "byu_speech" &&
        source !== "church_publication",
    )
  ) {
    throw new RangeError("Choose at least one valid source filter");
  }
  const retrievalQuestion = [...history.slice(-3), question]
    .filter(Boolean)
    .join("\nFollow-up question: ");
  const embedding = await embedApplicationQuestion(retrievalQuestion);
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY)
    throw new Error(
      "Configure Supabase service access for full-corpus retrieval",
    );
  const client = createServiceDatabaseClient();
  const { data, error } = await client.rpc("search_chunks", {
    query_embedding: JSON.stringify(embedding.map(Math.fround)),
    query_configuration: questionConfiguration,
    source_types: [...sources],
    match_limit: 20,
    minimum_similarity: -1,
  });
  if (error) throw new Error("Full-corpus vector search failed");
  const matches = validateMatches(data, sources);
  const catalog = await readCatalog(
    process.env.GOSPEL_CATALOG_PATH ?? join(root, "data", "catalog.json"),
  );
  const passages = matches.map((match) =>
    resolveCatalogPassage(match, catalog),
  );
  const ranked = passages
    .map((passage) => ({
      passage,
      lexical: lexicalScore(retrievalQuestion, passage.displayText),
    }))
    .sort(
      (a, b) =>
        0.55 * b.passage.similarity +
          0.45 * b.lexical -
          (0.55 * a.passage.similarity + 0.45 * a.lexical) ||
        (a.passage.chunkId < b.passage.chunkId
          ? -1
          : a.passage.chunkId > b.passage.chunkId
            ? 1
            : 0),
    );

  let top = ranked.slice(0, 3);
  if (sources.length > 1) {
    for (const source of sources) {
      if (!top.some((candidate) => candidate.passage.source === source)) {
        const covered = ranked.find(
          (candidate) => candidate.passage.source === source,
        );
        if (covered) {
          top = [...top.slice(0, 2), covered];
        }
      }
    }
  }
  const maxSimilarity = top[0]?.passage.similarity ?? -1;
  const maxLexical = top[0]?.lexical ?? 0;
  const insufficient =
    (maxLexical < 0.35 && maxSimilarity < 0.22) || maxSimilarity < 0.12;
  return {
    passages: top.map(({ passage, lexical }) => ({
      ...passage,
      lexicalScore: lexical,
    })),
    insufficient,
    retrievalQuestion,
    maxSimilarity,
    maxLexical,
  };
}
