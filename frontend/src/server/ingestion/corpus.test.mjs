// AI-assisted: see AI-ATTRIBUTION.md
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  GospelLibraryCollector,
  ScriptureCollector,
  ByuSpeechCollector,
} from "./collectors.ts";
import {
  stableId,
  reuseChunk,
  preparePage,
  resolveCatalogPassage,
  validateMatches,
} from "./corpus.ts";
import { buildScriptureUrl } from "../citations/urls.ts";

const publication = {
  id: stableId("test"),
  title: "New Testament",
  publication_type: "scripture",
  author: null,
  source_url:
    "https://www.churchofjesuschrist.org/study/scriptures/nt?lang=eng",
  fetch_url: null,
  language: "eng",
  edition: "test",
  speech_date: null,
  created_at: "2026-12-08T00:00:00.000Z",
};
const page = {
  publicationId: publication.id,
  title: "John 3",
  url: "https://www.churchofjesuschrist.org/study/scriptures/nt/john/3?lang=eng",
  book: "john",
  chapter: 3,
  parserVersion: 12,
  units: Array.from({ length: 7 }, (_, i) => ({
    number: i + 1,
    text: `Verse ${i + 1}`,
    boundary: "chapter",
    anchor: null,
  })),
};

test("all Standard Works derive chapter/section URLs and reject cross-work books", () => {
  for (const [collection, book, chapter] of [
    ["ot", "gen", 50],
    ["nt", "rev", 22],
    ["bofm", "moro", 10],
    ["dc-testament", "dc", 138],
    ["dc-testament", "od", 2],
    ["pgp", "a-of-f", 1],
  ]) {
    assert.match(
      buildScriptureUrl(
        { collection, book, chapter, startVerse: 1, endVerse: 2 },
        3,
      ),
      new RegExp(`/${collection}/${book}/${chapter}.*id=p1-p2`),
    );
  }
  for (const [collection, book, chapter] of [
    ["ot", "moro", 1],
    ["nt", "john", 22],
    ["dc-testament", "dc", 139],
    ["pgp", "a-of-f", 2],
    ["__proto__", "x", 1],
  ]) {
    assert.throws(
      () => buildScriptureUrl({ collection, book, chapter, startVerse: 1 }, 3),
      RangeError,
    );
  }
});
test("work-level chunks resolve their own chapter, verify hashes, and retain boundaries", () => {
  const plan = preparePage(publication, page);
  assert.deepEqual(
    plan.chunks.map((c) => [c.book, c.chapter, c.start_unit, c.end_unit]),
    [
      ["john", 3, 1, 3],
      ["john", 3, 4, 6],
      ["john", 3, 7, 7],
    ],
  );
  assert.ok(plan.chunks.every((c) => !("text" in c) && !("title" in c)));
  const catalog = { version: 1, publications: [publication], pages: [page] };
  const match = { publication, chunk: plan.chunks[1], similarity: 0.8 };
  const resolved = resolveCatalogPassage(match, catalog);
  assert.equal(resolved.title, "John 3");
  assert.equal(resolved.scriptureCollection, "nt");
  assert.match(resolved.citation.url, /nt\/john\/3/);
  assert.deepEqual(
    [resolved.contextStartUnit, resolved.contextEndUnit],
    [3, 7],
  );
  const changed = structuredClone(catalog);
  changed.pages[0].units[3].text = "changed";
  assert.throws(() => resolveCatalogPassage(match, changed), /changed/);
  assert.throws(
    () =>
      resolveCatalogPassage(
        { ...match, chunk: { ...match.chunk, chapter: 4 } },
        catalog,
      ),
    /catalog/,
  );
  assert.notEqual(
    preparePage(publication, { ...page, chapter: 4 }).chunks[0].id,
    plan.chunks[0].id,
  );
  const reversed = { ...publication };
  delete reversed.created_at;
  reversed.created_at = publication.created_at;
  assert.equal(
    resolveCatalogPassage({ ...match, publication: reversed }, catalog).text,
    resolved.text,
  );
  assert.throws(
    () =>
      validateMatches(
        [{ ...match, chunk: { ...match.chunk, embedding: [1] } }],
        ["scripture"],
      ),
    RangeError,
  );
});
test("collectors cache downloads, stay within a subtree and report incomplete collection", async () => {
  const directory = await mkdtemp(join(tmpdir(), "gospel-collector-test-"));
  try {
    const root =
      "https://www.churchofjesuschrist.org/study/manual/test?lang=eng";
    const chapter = root.replace("?", "/01?");
    const index =
      '<article><a href="/study/manual/test/01?lang=eng">one</a><a href="/study/manual/test/01">duplicate</a><a href="/study/manual/other/01">other</a><a href="/study/manual/test/02?lang=spa">Spanish</a></article>';
    const html =
      '<article><h1>Lesson</h1><div class="body-block"><h2 id="h1">Title</h2><p id="p1">Learn <sup>1</sup>charity.</p><ul><li>Serve.</li></ul><p id="p2">Pray.</p></div></article>';
    let requests = 0;
    const transport = async (url) => {
      requests++;
      assert.ok([root, chapter].includes(url));
      return new Response(url === root ? index : html, {
        headers: { "content-type": "text/html" },
      });
    };
    const collector = new GospelLibraryCollector({
      url: root,
      cacheDirectory: directory,
      maxPages: 2,
      fetchNew: true,
      transport,
    });
    const report = await collector.collect();
    assert.equal(report.failures.length, 0);
    assert.equal(report.collected.length, 1);
    assert.equal(requests, 2);
    assert.equal(report.collected[0].units[0].text, "Learn charity.\nServe.");
    assert.equal(report.collected[0].units[0].anchor, "p1");
    const offline = new GospelLibraryCollector({
      url: root,
      cacheDirectory: directory,
      maxPages: 2,
    });
    assert.deepEqual(await offline.collect(), report);
    assert.equal(requests, 2);
    const limited = new GospelLibraryCollector({
      url: root,
      cacheDirectory: directory,
      maxPages: 1,
    });
    assert.match((await limited.collect()).failures[0].error, /incomplete/);
    assert.throws(
      () => collector.canonicalUrl("https://example.com/"),
      RangeError,
    );
    assert.throws(
      () =>
        new GospelLibraryCollector({
          url: root,
          cacheDirectory: directory,
          maxPages: 0,
        }),
      RangeError,
    );
    assert.throws(
      () =>
        collector.extractContent(
          '<article><h1>Lesson</h1><div class="body-block"><table><tr><td>text</td></tr></table></div></article>',
          chapter,
        ),
      /Unsupported/,
    );
    const scriptures = new ScriptureCollector({
      url: "https://www.churchofjesuschrist.org/study/scriptures/nt",
      cacheDirectory: directory,
      maxPages: 1,
    });
    const verses = scriptures.extractContent(
      '<article><h1>John 3</h1><div class="body-block"><p id="p1"><span class="verse-number">1</span> First.</p><p id="p2">2 Second.</p></div></article>',
      page.url,
    );
    assert.deepEqual(
      [verses.book, verses.chapter, verses.units[0].text],
      ["john", 3, "First."],
    );
    assert.throws(
      () =>
        scriptures.extractContent(
          '<article><div class="body-block"><p id="p2">Gap.</p></div></article>',
          page.url,
        ),
      /Missing/,
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
test("shared BYU collector reproduces the retained speech paragraph text without fetching", async () => {
  const collector = new ByuSpeechCollector({
    url: "https://speeches.byu.edu/talks/dieter-f-uchtdorf/joyfully-receive-the-unexpected-messiah/",
    cacheDirectory: "unused",
    maxPages: 1,
  });
  const root = new URL("../../../../", import.meta.url);
  const html = await readFile(
    new URL("data/sources/byu-speeches/uchtdorf-2025-04-15.html", root),
    "utf8",
  );
  const expected = JSON.parse(
    await readFile(
      new URL("data/samples/uchtdorf-2025-04-15/paragraphs.json", root),
      "utf8",
    ),
  );
  const actual = collector.extractContent(html, collector.startUrl.href);
  assert.deepEqual(
    actual.units.map((u) => u.text),
    expected.map((u) => u.text),
  );
});

test("cache reuse preserves historical chunk IDs and refuses malformed saved vectors", () => {
  const expected = preparePage(publication, page).chunks[0];
  const saved = {
    ...expected,
    id: stableId("historical ID"),
    embedding: Array(1536).fill(0.1),
  };
  assert.equal(reuseChunk(expected, [saved]).id, saved.id);
  assert.equal(reuseChunk(expected, [saved]).embedding, saved.embedding);
  const changed = { ...expected, content_hash: "a".repeat(64) };
  assert.equal(reuseChunk(changed, [saved]), changed);
  assert.throws(
    () => reuseChunk(expected, [{ ...saved, embedding: [1] }]),
    /cache mismatch/,
  );
});

test("retained snapshots resolve old and new hashes independently", () => {
  const oldPlan = preparePage(publication, page);
  const changedPage = structuredClone(page);
  changedPage.units[0].text = "Updated verse";
  const newPlan = preparePage(publication, changedPage);
  const catalog = {
    version: 1,
    publications: [publication],
    pages: [page, changedPage],
  };
  assert.equal(
    resolveCatalogPassage(
      { publication, chunk: oldPlan.chunks[0], similarity: 1 },
      catalog,
    ).text,
    oldPlan.input[0],
  );
  assert.equal(
    resolveCatalogPassage(
      { publication, chunk: newPlan.chunks[0], similarity: 1 },
      catalog,
    ).text,
    newPlan.input[0],
  );
});
