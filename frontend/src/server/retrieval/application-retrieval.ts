// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { createServiceDatabaseClient } from "../db/service-client.ts";
import { createOpenAIEmbeddingProvider } from "../ingestion/openai-embeddings.ts";
import { embedQuestions, checkQuestion, validateHostedMatches, questionConfiguration } from "./question-search.ts";
import { resolvePassage } from "./resolve-passage.ts";
import type { Publication } from "./vector-search.ts";
import { scriptureChunkingStrategy } from "../ingestion/scripture-chunks.ts";
import { byuChunkingStrategy } from "../ingestion/byu-chunks.ts";
import { checkFingerprint, savedEmbeddingSha256 } from "../ingestion/sample-storage.ts";
import type { ChunkingStrategy, ParsedSource } from "../ingestion/types.ts";
import { adaptWorkMatches, type RetainedSource } from "./work-matches.ts";
import { expansionPlanSha256, expansionCollectionSha256, requireHash, expansionStreams, type ExpansionPlan, type CollectedPage } from "../ingestion/work-corpus.ts";
import { parsers } from "../ingestion/registry.ts";
import { resolveSourceFilters, type SourceFilter } from "../../lib/source-filters.ts";
import { loadStudyCatalogue, studySources } from "../ingestion/study-corpus.ts";

export type { SourceFilter } from "../../lib/source-filters.ts";
export type ResolvedPassage = ReturnType<typeof resolvePassage> & {
  displayText: string;
  contextStartUnit: number;
  contextEndUnit: number;
  originalHashScope: boolean;
  units: readonly { number: number; text: string; anchor: string | null }[];
  scriptureVerseCount: number | null;
};

const stopWords = new Set(["a", "an", "and", "are", "as", "at", "be", "can", "did", "do", "does", "for", "from", "how", "i", "in", "is", "it", "me", "of", "on", "or", "should", "that", "the", "to", "what", "when", "while", "with"]);
const root = process.cwd().endsWith("frontend") ? join(process.cwd(), "..") : process.cwd();
let parsedCache: Promise<Map<string, { parsed: ParsedSource; parserVersion: number; chunker: ChunkingStrategy }>> | null = null;
const run = promisify(execFile);

function exactTokens(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9]+(?:'[a-z0-9]+)?/g)?.filter((word) => word.length > 2 && !stopWords.has(word)) ?? [];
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
  if (loweredQuery.includes("heart") && loweredText.includes("heart")) score += 0.2;
  if (loweredQuery.includes("christ") && loweredText.includes("christ")) score += 0.1;
  return Math.min(1, score);
}

async function findCachedQueryVector(question: string): Promise<number[] | null> {
  const folder = join(root, "data", "retrieval");
  let names: string[];
  try { names = await readdir(folder); } catch { return null; }
  for (const name of names) {
    if (!name.startsWith("queries-") || !name.endsWith(".json")) continue;
    try {
      const artifact = JSON.parse(await readFile(join(folder, name), "utf8"));
      const index = artifact.questions?.indexOf(question);
      if (!Array.isArray(artifact.questions) || index < 0) continue;
      const result = artifact.result;
      if (result?.configurationId !== questionConfiguration || result.execution !== "remote" ||
          result.model !== "text-embedding-3-small" || !Array.isArray(result.vectors?.[index])) continue;
      return result.vectors[index];
    } catch { continue; }
  }
  return null;
}

async function embedApplicationQuestion(question: string): Promise<number[]> {
  const cached = await findCachedQueryVector(question);
  if (cached) return cached;
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("Configure OPENAI_API_KEY locally for new questions");
  const result = await embedQuestions([question], createOpenAIEmbeddingProvider(key));
  return result.vectors[0];
}

function sourceMetadata(publication: Publication) {
  return {
    title: publication.title, publication_type: publication.publication_type,
    author: publication.author, source_url: publication.source_url, fetch_url: publication.fetch_url,
    language: publication.language, edition: publication.edition,
    scripture_type: publication.scripture_type, scripture_book: publication.scripture_book,
    scripture_chapter_or_section: publication.scripture_chapter_or_section,
    speech_date: publication.speech_date,
  };
}

function stableId(value: string): string {
  const hex = createHash("sha256").update(value).digest("hex").slice(0, 32);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export async function loadApplicationSources() {
  if (!parsedCache) {
    parsedCache = (async () => {
      const sampleBytes = await readFile(join(root, "data", "embeddings", "sample-openai.json"));
      checkFingerprint(sampleBytes, savedEmbeddingSha256);
      const sampleArtifact = JSON.parse(sampleBytes.toString("utf8"));
      if (sampleArtifact.records?.publications?.length !== 2 ||
          sampleArtifact.records?.content_chunks?.length !== 37) {
        throw new Error("Retained source metadata artifact is incomplete");
      }
      const samplePublications = sampleArtifact.records.publications as Publication[];
      const scriptures = samplePublications.find((publication) =>
        publication.publication_type === "scripture" && publication.scripture_book === "moro" &&
        publication.scripture_chapter_or_section === 7);
      const speech = samplePublications.find((publication) => publication.publication_type === "byu_speech");
      if (!scriptures || !speech) throw new Error("Retained publication metadata is incomplete");

      await run("python", [join(process.cwd(), "scripts", "extract-moroni-sample.py")], {
        cwd: process.cwd(), maxBuffer: 1024 * 1024,
      });
      await run("python", [join(process.cwd(), "scripts", "extract-uchtdorf-sample.py")], {
        cwd: process.cwd(), maxBuffer: 1024 * 1024,
      });
      const verses: { number: number; text: string }[] = JSON.parse(await readFile(join(root, "data", "samples", "moroni-7", "verses.json"), "utf8"));
      const paragraphs: { number: number; text: string; section_anchor: string }[] = JSON.parse(await readFile(join(root, "data", "samples", "uchtdorf-2025-04-15", "paragraphs.json"), "utf8"));
      if (!Array.isArray(verses) || verses.length !== 48 || !Array.isArray(paragraphs) || paragraphs.length !== 78) {
        throw new Error("Retained source units are incomplete");
      }
      const sources = new Map<string, RetainedSource>([
        [scriptures.id, {
          parsed: { publication: sourceMetadata(scriptures), expectedUnitCount: 48,
            units: verses.map((verse) => ({ number: verse.number, text: verse.text, boundary: "bofm/moro/7", anchor: null })) },
          parserVersion: 1,
          chunker: scriptureChunkingStrategy,
        }],
        [speech.id, {
          parsed: { publication: sourceMetadata(speech), expectedUnitCount: 78,
            units: paragraphs.map((paragraph) => ({ number: paragraph.number, text: paragraph.text,
              boundary: paragraph.section_anchor, anchor: paragraph.section_anchor })) },
          parserVersion: 2,
          chunker: byuChunkingStrategy,
        }],
      ]);
      const verseBytes = await readFile(join(root, "data", "samples", "book-of-mormon", "verses.json"));
      if (createHash("sha256").update(verseBytes).digest("hex") !== parsers[3].sourceSha256) {
        throw new Error("Book of Mormon source fingerprint mismatch");
      }
      const verseArtifact = JSON.parse(verseBytes.toString("utf8"));
      if (verseArtifact.publication !== "Book of Mormon" || verseArtifact.sourceScope !== "Book of Mormon only" ||
          verseArtifact.verses?.length !== 6604) throw new Error("Book of Mormon source artifact is incomplete");
      const chapterGroups = new Map<string, typeof verseArtifact.verses>();
      for (const verse of verseArtifact.verses) {
        const key = `${verse.book}/${verse.chapter}`;
        if (!chapterGroups.has(key)) chapterGroups.set(key, []);
        chapterGroups.get(key)?.push(verse);
      }
      if (chapterGroups.size !== 239) throw new Error("Expected all 239 Book of Mormon chapters");
      for (const [key, chapterVerses] of chapterGroups) {
        const first = chapterVerses[0];
        const [book, chapterText] = key.split("/");
        const chapter = Number(chapterText);
        const sourceUrl = `https://www.churchofjesuschrist.org/study/scriptures/bofm/${book}/${chapter}?lang=eng`;
        if (chapterVerses.some((verse: { source_url: string }) => verse.source_url !== sourceUrl) ||
            chapterVerses.some((verse: { number: number }, index: number) => verse.number !== index + 1)) {
          throw new Error(`Invalid Book of Mormon source units for ${key}`);
        }
        if (key === "moro/7") continue;
        const publicationId = stableId(`bofm:${book}:${chapter}`);
        const metadata = {
          title: `${first.book_name} ${chapter}`, publication_type: "scripture" as const,
          author: null, source_url: sourceUrl, fetch_url: sourceUrl, language: "eng",
          edition: "Official Church study scriptures", scripture_type: "bofm",
          scripture_book: book, scripture_chapter_or_section: chapter, speech_date: null,
        };
        if (sources.has(publicationId)) throw new Error("Duplicate Book of Mormon publication identity");
        sources.set(publicationId, {
          parsed: {
            publication: metadata, expectedUnitCount: chapterVerses.length,
            units: chapterVerses.map((verse: { number: number; text: string }) => ({
              number: verse.number, text: verse.text, boundary: `bofm/${book}/${chapter}`, anchor: null,
            })),
          },
          parserVersion: 3,
          chunker: scriptureChunkingStrategy,
        });
      }
      if (sources.size !== 240) throw new Error("Expected the complete Book of Mormon and retained BYU speech");
      for (const [id, source] of [...sources]) {
        const m = source.parsed.publication;
        if (m.publication_type === "scripture") sources.set(`${m.scripture_type}/${m.scripture_book}/${m.scripture_chapter_or_section}/${source.chunker.version}`, source);
        else sources.set(id, source);
      }
      const planBytes = await readFile(join(root, "data/preparations/standard-works-expansion-v2.json"));
      const collectionBytes = await readFile(join(root, "data/sources/standard-works-expansion/collection.json"));
      requireHash(planBytes, expansionPlanSha256); requireHash(collectionBytes, expansionCollectionSha256);
      const plan = JSON.parse(planBytes.toString("utf8")) as ExpansionPlan;
      const collected = JSON.parse(collectionBytes.toString("utf8")) as { pages: CollectedPage[] };
      const pages = new Map(collected.pages.map(p => [p.path, p]));
      for (const page of plan.pages) {
        const raw = pages.get(page.path);
        if (!raw) throw new Error("Missing retained expansion page");
        const [collection, book, token] = page.path.split("/");
        for (const stream of expansionStreams(page, raw)) {
          sources.set(`${page.path}/${stream.chunker.version}`, {
            parserVersion: stream.parserVersion, chunker: stream.chunker,
            parsed: { publication: { title: page.title, publication_type: "scripture", author: null,
              source_url: page.sourceUrl, fetch_url: null, language: "eng", edition: "Official Church study scriptures (retained 2026-12-08)",
              scripture_type: collection, scripture_book: book, scripture_chapter_or_section: Number(token.replace("fac-", "")), speech_date: null },
              units: stream.units, expectedUnitCount: stream.units.length },
          });
        }
      }
      return sources;
    })();
  }
  return parsedCache;
}

function expandedPassage(passage: ResolvedPassage, source: { parsed: ParsedSource }) {
  if (passage.source === "church_publication") return { ...passage, displayText: passage.text,
    contextStartUnit: passage.startUnit, contextEndUnit: passage.endUnit, originalHashScope: true,
    units: source.parsed.units.filter(u => u.number >= passage.startUnit && u.number <= passage.endUnit), scriptureVerseCount: null };
  const units = source.parsed.units;
  const coreStart = passage.startUnit;
  const coreEnd = passage.endUnit;
  let contextStart = coreStart;
  let contextEnd = coreEnd;
  for (let i = 0; i < units.length; i++) {
    if (units[i].number === coreStart) contextStart = units[i - 1]?.boundary === units[i].boundary
      ? units[i - 1].number : coreStart;
  }
  for (let i = 0; i < units.length; i++) {
    if (units[i].number === coreEnd) contextEnd = units[i + 1]?.boundary === units[i].boundary
      ? units[i + 1].number : coreEnd;
  }
  const context = units.filter((unit: { number: number }) => unit.number >= contextStart && unit.number <= contextEnd);
  return {
    ...passage,
    displayText: context.map((unit: { text: string }) => unit.text).join("\n\n"),
    contextStartUnit: contextStart,
    contextEndUnit: contextEnd,
    originalHashScope: contextStart === coreStart && contextEnd === coreEnd,
    units: context.map((unit: { number: number; text: string; anchor: string | null }) => ({
      number: unit.number, text: unit.text, anchor: unit.anchor,
    })),
    scriptureVerseCount: passage.source === "scripture" && passage.citation.kind !== "scripture-paragraph"
      ? source.parsed.expectedUnitCount : null,
  };
}

export type RetrievalOptions = {
  excludeChunkIds?: readonly string[];
  includeHistory?: boolean;
};

export function excludeRetrievedPassages<T extends { chunkId: string }>(
  passages: readonly T[],
  excludeChunkIds: readonly string[] = [],
): T[] {
  if (!excludeChunkIds.length) return [...passages];
  const excluded = new Set(excludeChunkIds);
  return passages.filter((passage) => !excluded.has(passage.chunkId));
}

export async function retrieveApplicationPassages(
  question: string,
  filters: readonly (SourceFilter | "scripture")[],
  history: readonly string[] = [],
  options: RetrievalOptions = {},
) {
  checkQuestion(question);
  const { sourceTypes: sources, publicationUrls } = resolveSourceFilters(filters);
  const useHistory = options.includeHistory ?? true;
  const retrievalQuestion = useHistory
    ? [...history.slice(-3), question].filter(Boolean).join("\nFollow-up question: ")
    : question;
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) throw new Error("Configure Supabase service access for full-corpus retrieval");
  const catalog = sources.some(source => source !== "church_publication")
    ? await loadApplicationSources() : new Map<string, RetainedSource>();
  if (sources.includes("church_publication")) {
    for (const [key, value] of studySources(await loadStudyCatalogue(root))) catalog.set(key, value);
  }
  const embedding = await embedApplicationQuestion(retrievalQuestion);
  const client = createServiceDatabaseClient();
  const { data, error } = await client.rpc("search_chunks", {
    query_embedding: JSON.stringify(embedding.map(Math.fround)),
    query_configuration: questionConfiguration,
    source_types: [...sources],
    match_limit: 20,
    minimum_similarity: -1,
    publication_urls: publicationUrls,
  });
  if (error) throw new Error(`Full-corpus vector search failed: ${error.message}`);
  if (!Array.isArray(data) || data.some(row => !publicationUrls.includes(row.publication?.source_url))) {
    throw new Error("Search returned an unselected work");
  }
  const retained = adaptWorkMatches(data, catalog);
  const matches = validateHostedMatches(retained.rows, { sources, limit: 20, minSimilarity: -1 });
  const passages = excludeRetrievedPassages(
    matches.map((match) => {
      const source = retained.sources.get(match.chunk.id);
      if (!source) throw new RangeError("Passage publication is not registered");
      return expandedPassage(resolvePassage(match, source) as ResolvedPassage, { parsed: source.parsed });
    }),
    options.excludeChunkIds,
  );
  const ranked = passages.map((passage) => ({
    passage,
    lexical: lexicalScore(retrievalQuestion, passage.displayText),
  })).sort((a, b) => (0.55 * b.passage.similarity + 0.45 * b.lexical) -
    (0.55 * a.passage.similarity + 0.45 * a.lexical) ||
    (a.passage.chunkId < b.passage.chunkId ? -1 : a.passage.chunkId > b.passage.chunkId ? 1 : 0));

  const answerPassageLimit = 4;
  let top = ranked.slice(0, answerPassageLimit);
  if (sources.length === 2) {
    for (const source of sources) {
      if (!top.some((candidate) => candidate.passage.source === source)) {
        const covered = ranked.find((candidate) => candidate.passage.source === source);
        if (covered) {
          top = [...top.slice(0, answerPassageLimit - 1), covered];
        }
      }
    }
  }
  const maxSimilarity = top[0]?.passage.similarity ?? -1;
  const maxLexical = top[0]?.lexical ?? 0;
  const insufficient = top.length === 0 || (maxLexical < 0.35 && maxSimilarity < 0.22) || maxSimilarity < 0.12;
  return { passages: top.map(({ passage, lexical }) => ({ ...passage, lexicalScore: lexical })), insufficient,
    retrievedPassages: ranked.map(({ passage }) => passage),
    retrievalQuestion, maxSimilarity, maxLexical };
}
