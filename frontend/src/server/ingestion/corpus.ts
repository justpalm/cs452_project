// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { createHash } from "node:crypto";
import { readFile, mkdir, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { scriptureChunkingStrategy } from "./scripture-chunks.ts";
import { byuChunkingStrategy } from "./byu-chunks.ts";
import { checkEmbeddingInputs } from "./embeddings.ts";
import { parsers } from "./registry.ts";
import {
  buildScriptureUrl,
  type ScriptureReference,
} from "../citations/urls.ts";

export type SourceType = "scripture" | "byu_speech" | "church_publication";
export type Publication = {
  id: string;
  title: string;
  publication_type: SourceType;
  author: string | null;
  source_url: string;
  fetch_url: string | null;
  language: string;
  edition: string | null;
  speech_date: string | null;
  created_at: string;
};
export type Chunk = {
  id: string;
  publication_id: string;
  book: string | null;
  chapter: number | null;
  start_unit: number;
  end_unit: number;
  start_anchor: string | null;
  end_anchor: string | null;
  embedding: number[] | null;
  content_hash: string;
  parser_version: number;
  chunking_version: number;
  embedding_model: number;
  created_at: string;
  retired_at: string | null;
};
export type Page = {
  publicationId: string;
  title: string;
  url: string;
  book: string | null;
  chapter: number | null;
  parserVersion: number;
  units: {
    number: number;
    text: string;
    boundary: string;
    anchor: string | null;
  }[];
};
// Text lives only in this local catalog, never in database rows.
export type Catalog = {
  collections?: Record<string, string>;
  version: 1;
  publications: Publication[];
  pages: Page[];
};
export type Match = {
  publication: Publication;
  chunk: Omit<Chunk, "embedding">;
  similarity: number;
};
export const hash = (text: string) =>
  createHash("sha256").update(text, "utf8").digest("hex");
export function stableId(text: string): string {
  const h = hash(text).slice(0, 32);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
export function pageKey(
  page: Pick<Page, "publicationId" | "book" | "chapter">,
): string {
  return JSON.stringify([page.publicationId, page.book, page.chapter]);
}

/** Reuse by immutable locator/text/configuration, including IDs from old imports. */
export function reuseChunk(expected: Chunk, saved: readonly Chunk[]): Chunk {
  const samePassage = (chunk: Chunk) =>
    chunk.publication_id === expected.publication_id &&
    chunk.book === expected.book &&
    chunk.chapter === expected.chapter &&
    chunk.start_unit === expected.start_unit &&
    chunk.end_unit === expected.end_unit &&
    chunk.content_hash === expected.content_hash &&
    chunk.start_anchor === expected.start_anchor &&
    chunk.end_anchor === expected.end_anchor &&
    chunk.parser_version === expected.parser_version &&
    chunk.chunking_version === expected.chunking_version &&
    chunk.embedding_model === expected.embedding_model &&
    chunk.retired_at === null;
  const cached = saved.find(
    (chunk) => chunk.id === expected.id || samePassage(chunk),
  );
  if (!cached) return expected;
  if (
    !samePassage(cached) ||
    cached.embedding?.length !== 1536 ||
    cached.embedding.some(
      (n) => !Number.isFinite(n) || !Number.isFinite(Math.fround(n)),
    ) ||
    !cached.embedding.some((n) => Math.fround(n) !== 0)
  )
    throw new Error("Embedding cache mismatch");
  return cached;
}
export function collectionFromUrl(
  value: string,
): ScriptureReference["collection"] {
  const url = new URL(value);
  const collection = url.pathname.split("/")[3];
  if (
    url.origin !== "https://www.churchofjesuschrist.org" ||
    !/^\/study\/scriptures\/(ot|nt|bofm|dc-testament|pgp)(\/|$)/.test(
      url.pathname,
    )
  ) {
    throw new RangeError("Expected a canonical Standard Works URL");
  }
  return collection as ScriptureReference["collection"];
}
export function checkPublication(publication: Publication): void {
  if (
    !/^[0-9a-f-]{36}$/i.test(publication.id) ||
    !publication.title?.trim() ||
    !["scripture", "byu_speech", "church_publication"].includes(
      publication.publication_type,
    ) ||
    !publication.language?.trim() ||
    !Number.isFinite(Date.parse(publication.created_at))
  ) {
    throw new RangeError("Invalid publication metadata");
  }
  for (const value of [publication.author, publication.edition]) {
    if (value !== null && (typeof value !== "string" || !value.trim()))
      throw new RangeError("Invalid optional publication metadata");
  }
  if (
    publication.speech_date !== null &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(publication.speech_date) ||
      !Number.isFinite(Date.parse(publication.speech_date)) ||
      new Date(publication.speech_date).toISOString().slice(0, 10) !==
        publication.speech_date)
  ) {
    throw new RangeError("Invalid speech date");
  }
  if (
    publication.publication_type === "byu_speech" &&
    publication.speech_date === null
  )
    throw new RangeError("BYU speech date is required");
  for (const value of [publication.source_url, publication.fetch_url].filter(
    (v) => v !== null,
  )) {
    const url = new URL(value!);
    if (url.protocol !== "https:" || url.username || url.password)
      throw new RangeError("Invalid source URL");
  }
  if (publication.publication_type === "scripture") {
    collectionFromUrl(publication.source_url);
    if (!publication.edition?.trim())
      throw new RangeError("Scripture edition is required");
  }
}
export function preparePage(
  publication: Publication,
  page: Page,
): { chunks: Chunk[]; input: string[] } {
  checkPublication(publication);
  if (
    page.publicationId !== publication.id ||
    !page.title?.trim() ||
    !Number.isSafeInteger(page.parserVersion) ||
    !Object.hasOwn(parsers, page.parserVersion)
  ) {
    throw new RangeError("Invalid source page");
  }
  const scripture = publication.publication_type === "scripture";
  if (scripture) {
    buildScriptureUrl(
      {
        collection: collectionFromUrl(publication.source_url),
        book: page.book!,
        chapter: page.chapter!,
        startVerse: 1,
      },
      page.units.length,
    );
  } else if (page.book !== null || page.chapter !== null)
    throw new RangeError("Only scripture uses book/chapter locators");
  const strategy = scripture ? scriptureChunkingStrategy : byuChunkingStrategy;
  const drafts = strategy.chunk(page.units);
  const input = drafts.map((draft) => draft.text);
  checkEmbeddingInputs(input, 1);
  return {
    input,
    chunks: drafts.map((draft) => ({
      id: stableId(
        `${pageKey(page)}:${strategy.version}:${draft.start_unit}:${draft.end_unit}:${hash(draft.text)}:${page.parserVersion}`,
      ),
      publication_id: publication.id,
      book: page.book,
      chapter: page.chapter,
      start_unit: draft.start_unit,
      end_unit: draft.end_unit,
      start_anchor: draft.start_anchor,
      end_anchor: draft.end_anchor,
      content_hash: hash(draft.text),
      embedding: null,
      parser_version: page.parserVersion,
      chunking_version: strategy.version,
      embedding_model: scripture ? 1 : 2,
      created_at: publication.created_at,
      retired_at: null,
    })),
  };
}
export function resolveCatalogPassage(match: Match, catalog: Catalog) {
  const { publication, chunk } = match;
  const strategy =
    publication.publication_type === "scripture"
      ? scriptureChunkingStrategy
      : byuChunkingStrategy;
  const page = catalog.pages.find(
    (page) =>
      pageKey(page) ===
        pageKey({
          publicationId: publication.id,
          book: chunk.book,
          chapter: chunk.chapter,
        }) &&
      page.parserVersion === chunk.parser_version &&
      strategy
        .chunk(page.units)
        .some(
          (draft) =>
            draft.start_unit === chunk.start_unit &&
            draft.end_unit === chunk.end_unit &&
            hash(draft.text) === chunk.content_hash,
        ),
  );
  const retained = catalog.publications.find((p) => p.id === publication.id);
  if (
    !page ||
    !retained ||
    !isDeepStrictEqual(
      { ...retained, created_at: null },
      { ...publication, created_at: null },
    ) ||
    chunk.publication_id !== publication.id ||
    page.parserVersion !== chunk.parser_version ||
    chunk.retired_at !== null
  ) {
    throw new RangeError(
      "Source catalog or passage text changed; no matching retained snapshot",
    );
  }
  if (
    strategy.version !== chunk.chunking_version ||
    ![1, 2].includes(chunk.embedding_model)
  )
    throw new RangeError("Incompatible passage configuration");
  const draft = strategy
    .chunk(page.units)
    .find(
      (draft) =>
        draft.start_unit === chunk.start_unit &&
        draft.end_unit === chunk.end_unit,
    );
  if (
    !draft ||
    hash(draft.text) !== chunk.content_hash ||
    draft.start_anchor !== chunk.start_anchor ||
    draft.end_anchor !== chunk.end_anchor
  ) {
    throw new RangeError("Passage text, anchors or boundaries changed");
  }
  const first = chunk.start_unit - 1;
  const last = chunk.end_unit - 1;
  const start =
    page.units[first - 1]?.boundary === page.units[first].boundary
      ? first - 1
      : first;
  const end =
    page.units[last + 1]?.boundary === page.units[last].boundary
      ? last + 1
      : last;
  const units = page.units.slice(start, end + 1);
  const scripture = publication.publication_type === "scripture";
  const collection = scripture
    ? collectionFromUrl(publication.source_url)
    : null;
  const url = scripture
    ? buildScriptureUrl(
        {
          collection: collection!,
          book: chunk.book!,
          chapter: chunk.chapter!,
          startVerse: chunk.start_unit,
          endVerse: chunk.end_unit,
        },
        page.units.length,
      )
    : page.url;
  return {
    chunkId: chunk.id,
    publicationId: publication.id,
    title: page.title,
    source: publication.publication_type,
    similarity: match.similarity,
    startUnit: chunk.start_unit,
    endUnit: chunk.end_unit,
    text: draft.text,
    citation: { url, kind: scripture ? "verse-range" : "paragraph-range" },
    scriptureCollection: collection,
    scriptureBook: chunk.book,
    scriptureChapter: chunk.chapter,
    scriptureVerseCount: scripture ? page.units.length : null,
    sourceUrl: page.url,
    displayText: units.map((unit) => unit.text).join("\n\n"),
    units,
    contextStartUnit: start + 1,
    contextEndUnit: end + 1,
    originalHashScope: start === first && end === last,
  };
}
export function validateMatches(
  rows: unknown,
  sources: readonly SourceType[],
): Match[] {
  if (!Array.isArray(rows) || rows.length > 20)
    throw new RangeError("Invalid search result count");
  const ids = new Set<string>();
  let previous = Infinity;
  return rows.map((row) => {
    if (!row || !row.publication || !row.chunk || "embedding" in row.chunk)
      throw new RangeError("Invalid search result");
    checkPublication(row.publication);
    const c = row.chunk;
    if (
      !sources.includes(row.publication.publication_type) ||
      !/^[0-9a-f-]{36}$/i.test(c.id) ||
      ids.has(c.id) ||
      c.publication_id !== row.publication.id ||
      !Number.isSafeInteger(c.start_unit) ||
      c.start_unit < 1 ||
      !Number.isSafeInteger(c.end_unit) ||
      c.end_unit < c.start_unit ||
      !/^[0-9a-f]{64}$/.test(c.content_hash) ||
      c.retired_at !== null ||
      !Number.isFinite(row.similarity) ||
      row.similarity < -1 ||
      row.similarity > 1 ||
      row.similarity > previous
    )
      throw new RangeError("Invalid search metadata");
    ids.add(c.id);
    previous = row.similarity;
    return row as Match;
  });
}
export async function readCatalog(filename: string): Promise<Catalog> {
  const catalog = JSON.parse(await readFile(filename, "utf8"));
  if (
    catalog.version !== 1 ||
    !Array.isArray(catalog.publications) ||
    !Array.isArray(catalog.pages)
  )
    throw new Error("Invalid source catalog");
  return catalog;
}
export async function writeJson(filename: string, value: unknown) {
  await mkdir(dirname(filename), { recursive: true });
  await writeFile(`${filename}.tmp`, JSON.stringify(value), { mode: 0o600 });
  await rename(`${filename}.tmp`, filename);
}
