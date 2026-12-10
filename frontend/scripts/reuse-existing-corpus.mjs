// AI-assisted: see AI-ATTRIBUTION.md
// One-time OFFLINE bridge from retained paid artifacts. Never re-embed these.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  hash,
  pageKey,
  resolveCatalogPassage,
  readCatalog,
  writeJson,
} from "../src/server/ingestion/corpus.ts";
import {
  checkFingerprint,
  savedEmbeddingSha256,
} from "../src/server/ingestion/sample-storage.ts";
import { parsers } from "../src/server/ingestion/registry.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = async (path) =>
  JSON.parse(await readFile(join(root, path), "utf8"));
export async function reuseExistingCorpus() {
  const sampleBytes = await readFile(
    join(root, "data/embeddings/sample-openai.json"),
  );
  checkFingerprint(sampleBytes, savedEmbeddingSha256);
  const sample = JSON.parse(sampleBytes).records;
  const bom = await read("data/embeddings/book-of-mormon-openai.json");
  const preparationBytes = await readFile(
    join(root, "data/samples/book-of-mormon/verses.json"),
  );
  if (
    hash(preparationBytes.toString("utf8")) !== parsers[3].sourceSha256 ||
    bom.records?.content_chunks?.length !== 2262
  )
    throw new Error("Retained BoM artifact is incomplete");
  const verses = JSON.parse(preparationBytes).verses;
  const moroni = await read("data/samples/moroni-7/verses.json");
  const paragraphs = await read(
    "data/samples/uchtdorf-2025-04-15/paragraphs.json",
  );
  const oldPublications = [...sample.publications, ...bom.records.publications];
  const scriptures = oldPublications.filter(
    (p) => p.publication_type === "scripture",
  );
  const workId = scriptures.map((p) => p.id).sort()[0];
  const work = {
    ...scriptures.find((p) => p.id === workId),
    id: workId,
    title: "Book of Mormon",
    source_url:
      "https://www.churchofjesuschrist.org/study/scriptures/bofm?lang=eng",
    fetch_url: null,
    edition: "Retained English source snapshots",
  };
  const canonical = (p) => {
    const publication = { ...p };
    delete publication.scripture_type;
    delete publication.scripture_book;
    delete publication.scripture_chapter_or_section;
    return publication;
  };
  const speech = oldPublications.find(
    (p) => p.publication_type === "byu_speech",
  );
  const publications = [canonical(work), canonical(speech)];
  const pages = oldPublications.map((p) => {
    const scripture = p.publication_type === "scripture";
    const book = p.scripture_book;
    const chapter = p.scripture_chapter_or_section;
    const pdf = book === "moro" && chapter === 7;
    const sourceUnits = !scripture
      ? paragraphs
      : pdf
        ? moroni
        : verses.filter((v) => v.book === book && v.chapter === chapter);
    return {
      publicationId: scripture ? workId : p.id,
      title: p.title,
      url: p.source_url,
      book: scripture ? book : null,
      chapter: scripture ? chapter : null,
      parserVersion: !scripture ? 2 : pdf ? 1 : 3,
      provenance: p, // Local only: original edition, fetch location and acquisition metadata.
      units: sourceUnits.map((unit) => ({
        number: unit.number,
        text: unit.text,
        boundary: scripture ? `bofm/${book}/${chapter}` : unit.section_anchor,
        anchor: scripture ? null : unit.section_anchor,
      })),
    };
  });
  const catalog = {
    version: 1,
    publications,
    pages,
    collections: { [workId]: "scriptures", [speech.id]: "byu-speeches" },
  };
  const chunks = [...sample.content_chunks, ...bom.records.content_chunks].map(
    (chunk) => {
      const p = oldPublications.find((p) => p.id === chunk.publication_id);
      return {
        ...chunk,
        publication_id: p.publication_type === "scripture" ? workId : p.id,
        book: p.scripture_book,
        chapter: p.scripture_chapter_or_section,
      };
    },
  );
  if (
    chunks.length !== 2299 ||
    pages.length !== 240 ||
    new Set(pages.map(pageKey)).size !== pages.length
  )
    throw new Error("Incomplete retained catalog");
  for (const chunk of chunks) {
    if (
      chunk.embedding?.length !== 1536 ||
      chunk.embedding.some(
        (n) => !Number.isFinite(n) || !Number.isFinite(Math.fround(n)),
      ) ||
      !chunk.embedding.some((n) => Math.fround(n) !== 0)
    )
      throw new Error("Invalid retained vector");
    const publication = publications.find((p) => p.id === chunk.publication_id);
    resolveCatalogPassage({ publication, chunk, similarity: 1 }, catalog);
  }
  try {
    const existing = await readCatalog(join(root, "data/catalog.json"));
    if (
      existing.pages.some(
        (page) =>
          !pages.some(
            (retained) =>
              pageKey(retained) === pageKey(page) &&
              JSON.stringify(retained.units) === JSON.stringify(page.units),
          ),
      )
    ) {
      throw new Error(
        "The catalog contains new sources; refusing to reset it to the initial corpus",
      );
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  await writeJson(join(root, "data/catalog.json"), catalog);
  await writeJson(
    join(root, `data/embeddings/scriptures/${workId}/index.json`),
    {
      version: 1,
      publication: publications[0],
      chunks: chunks.filter((c) => c.publication_id === workId),
    },
  );
  await writeJson(
    join(root, `data/embeddings/byu-speeches/${speech.id}/index.json`),
    {
      version: 1,
      publication: publications[1],
      chunks: chunks.filter((c) => c.publication_id === speech.id),
    },
  );
  console.log(
    "Validated 2 publications, 240 source pages and 2,299 unchanged paid vectors; wrote local catalog and organized copies. No network or database writes.",
  );
  return { catalog, chunks };
}
