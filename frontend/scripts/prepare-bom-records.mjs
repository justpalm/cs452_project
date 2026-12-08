// AI-assisted: see AI-ATTRIBUTION.md
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const root = new URL("../../", import.meta.url);
const versesUrl = new URL("../../data/samples/book-of-mormon/verses.json", import.meta.url);
const outputUrl = new URL("../../data/embeddings/book-of-mormon-preparation.json", import.meta.url);
const createdAt = "2026-12-08T00:00:00.000Z";

function uuid(value) {
  const hex = createHash("sha256").update(value).digest("hex").slice(0, 32);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function require(condition, message) {
  if (!condition) throw new Error(message);
}

async function main() {
  const bytes = await readFile(versesUrl);
  const payload = JSON.parse(bytes.toString("utf8"));
  require(payload.publication === "Book of Mormon" && payload.source === "Official Church study scriptures",
    "Unexpected Book of Mormon source artifact");
  require(Array.isArray(payload.verses) && payload.verses.length === 6604,
    "Expected 6604 retained verses");

  const publications = [];
  const chunks = [];
  const inputs = [];
  const groups = new Map();
  for (const verse of payload.verses) {
    const key = `${verse.book}/${verse.chapter}`;
    if (key === "moro/7") continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(verse);
  }

  for (const [key, verses] of groups) {
    const [book, chapterText] = key.split("/");
    const chapter = Number(chapterText);
    const first = verses[0];
    const publicationId = uuid(`bofm:${book}:${chapter}`);
    const title = `${first.book_name} ${chapter}`;
    publications.push({
      id: publicationId,
      title,
      publication_type: "scripture",
      author: null,
      source_url: `https://www.churchofjesuschrist.org/study/scriptures/bofm/${book}/${chapter}?lang=eng`,
      fetch_url: `https://www.churchofjesuschrist.org/study/scriptures/bofm/${book}/${chapter}?lang=eng`,
      language: "eng",
      edition: "Official Church study scriptures",
      scripture_type: "bofm",
      scripture_book: book,
      scripture_chapter_or_section: chapter,
      speech_date: null,
      created_at: createdAt,
    });
    for (let index = 0; index < verses.length; index += 3) {
      const group = verses.slice(index, index + 3);
      const start = group[0].number;
      const end = group[group.length - 1].number;
      const text = group.map((verse) => verse.text).join("\n\n");
      const contentHash = createHash("sha256").update(text, "utf8").digest("hex");
      const chunkId = uuid(`bofm:${book}:${chapter}:${start}:${end}`);
      chunks.push({
        id: chunkId,
        publication_id: publicationId,
        start_unit: start,
        end_unit: end,
        start_anchor: null,
        end_anchor: null,
        embedding: null,
        content_hash: contentHash,
        parser_version: 3,
        chunking_version: 1,
        embedding_model: 1,
        created_at: createdAt,
        retired_at: null,
      });
      inputs.push({ chunkId, text });
    }
  }

  require(publications.length === 238, `Expected 238 publications after excluding Moroni 7, got ${publications.length}`);
  require(chunks.length > 2100, `Expected more than 2100 chapter chunks, got ${chunks.length}`);
  require(inputs.length === chunks.length, "Chunk/input count mismatch");
  require(new Set(publications.map((publication) => publication.id)).size === publications.length,
    "Duplicate publication identity");
  require(new Set(chunks.map((chunk) => chunk.id)).size === chunks.length,
    "Duplicate chunk identity");

  const output = {
    run: {
      source: "official-church-bom",
      parserVersion: 3,
      chunkingVersion: 1,
      embeddingModel: 1,
      preparationSha256: createHash("sha256").update(bytes).digest("hex"),
    },
    records: { publications, content_chunks: chunks },
    inputs,
  };
  await mkdir(new URL("../../data/embeddings/", import.meta.url), { recursive: true });
  await writeFile(outputUrl, JSON.stringify(output, null, 2) + "\n");
  console.log(JSON.stringify({
    publications: publications.length,
    chunks: chunks.length,
    versesExcludingMoroni7: payload.verses.length - 48,
  }));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "BOM record preparation failed");
  process.exitCode = 1;
});
