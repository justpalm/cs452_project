# Moroni 7 sample aligned with the ERD

The [saved ERD](erd/gospel-library-ai.pdf) defines the record shape. The local
sample follows its PUBLICATIONS and CONTENT_CHUNKS fields exactly; there are no
additional chunk columns. This is offline preparation, not database ingestion,
vector retrieval or answer generation. The existing chat remains a simulation.

## Run locally

The command now uses the [shared ingestion coordinator](../frontend/src/server/ingestion/README.md).
It invokes this source's parser adapter, applies the shared `ChunkingStrategy`
contract and creates records through the common ERD builder. This refactor leaves
the sample byte-for-byte unchanged and does not add the embedding step.

Requires Node 24, existing frontend dependencies, Python with PyMuPDF, and the
retained source at `data/sources/scriptures/Triple_Combination.pdf`.
From `frontend`:

```powershell
npm run sample:moroni
npm run sample:check
npm run citations:example
npm test
npm run lint
./node_modules/.bin/tsc --noEmit --incremental false
```

No command above loads environment files or makes API/database requests. Next.js
build/type-generation wrappers are intentionally excluded because they may load
local environment files. Course AI use and source-processing permissions were
confirmed by the user; see [AGENTS.md](../AGENTS.md).

## Minimal local artifacts

- `data/samples/moroni-7/verses.json`: temporary parser output containing only
  numbered verse text (`number`, `text`). This is not a database entity or column.
- `data/samples/moroni-7/chunks.json`: an object with `publications` (one row) and
  `content_chunks` (16 rows), using only the fields in the ERD.

Both stay ignored by Git. No PDF pages, bounding boxes, line audits, parser
descriptions, model descriptions or display labels are included in the records.
The earlier generated page-preview images were removed from this sample folder.
Original scripture PDFs and earlier, separately requested previews are unchanged.

The publication stores chapter citation destination in `source_url` and the
local PDF file URL in `fetch_url`. This file URL is a local-only sample location,
not a production deployment decision. `scripture_type` uses canonical `bofm` and
`scripture_book` uses `moro`; these are text fields, not a new schema enum.
Its language is `eng`; the edition is the English Triple Combination printed
6/2013, as stated in the source PDF. Author and speech date are null.

Each chunk stores its UUID, `publication_id`, inclusive verse boundaries, null
optional anchors, `content_hash`, integer processing references, creation time
and null `retired_at`. `embedding` is null because no vector was generated; the
ERD export does not mark that column NOT NULL. Never fabricate zero/test vectors.
Fixture UUIDs are fixed and creation time is retained on re-runs. This is not a
production ID allocator or a retirement/re-ingestion implementation.

## Parsing and grouping

The [offline PDF tool](../frontend/scripts/extract-moroni-sample.py) pins the exact
2013 input SHA-256 and layout; it is deliberately not a general scripture parser.
The input hash is recorded in [parser registry 1](../frontend/src/server/ingestion/registry.ts),
not added to publication rows. A different input fails rather than being parsed
with guessed coordinates. The tool reads the left column before the right,
excludes running headers, chapter summary and footnotes, removes only recognized
small cross-reference letters, and rejects unexpected small text. Verse 1 has no
printed numeral in this edition, so its opening text identifies it after the
Chapter 7 heading. Printed starts 2-48 must be consecutive. Stop at Chapter 8,
including the continuation of verse 48 immediately above it.

Normalize text to NFC, collapse layout whitespace and join wrapped lines with a
space. Rejoin lower-case words split by line-end ASCII/soft hyphens; preserve
punctuation, internal hyphens and em dashes. The original five-page source review
checked all 25 repairs; tests include verse 12's soft-hyphen case and verse 48's
final words. No OCR, external scripture fetch or inferred missing text is used.
The extraction tool needs page coordinates internally; they are not persisted.

[Chunker 1](../frontend/src/server/ingestion/scripture-chunks.ts) requires a complete,
ordered chapter and validated verse count. Group three whole verses, with no
overlap or chapter crossing. Preserve a shorter final group and never truncate
or split a verse. Join verse texts with two LF characters for SHA-256 and future
embedding input. All 48 verses produce exactly 16 chunks, 1-3 through 46-48;
synthetic tests cover the shorter-final-group cases.

The independent [processing registries](../frontend/src/server/ingestion/registry.ts)
assign parser ID 1, chunker ID 1 and embedding configuration ID 1. Configuration
1 selects OpenAI `text-embedding-3-small`, 1536 dimensions, float encoding, exact
chunk text without extra labels/URLs or preprocessing, and an application ceiling
of 8,000 input tokens with rejection rather than truncation. No provider revision
is pinned. Token counting and API execution are not implemented; this selection
must not be mistaken for completed embedding generation or input-limit checking.
Do not redefine these IDs when behavior/settings change.

## Citation strategies

[CitationStrategy](../frontend/src/server/citations/citation-strategy.ts) defines a typed
`build(input)` contract. Scripture and BYU implementations own their respective
validation and URL-building rules. The [service](../frontend/src/server/citations/service.ts)
registers them; callers select `scripture` or `byu_speech`. A new source supplies
another strategy to `createCitationService` without changing dispatcher logic.
Unknown source keys are rejected. This enables extensions without adding new
content sources to ingestion automatically.

The existing `buildScriptureUrl` and `buildByuCitation` functions remain compatible
wrappers. Scripture citation URLs and reference labels are derived from publication
metadata plus selected verse boundaries rather than duplicated on chunk records.
BYU retains verified speech URLs, optional existing section anchors, exact unique
paragraph text fragments, and explicit section/full-speech alternatives. There
is no live-link validation or browser-success detection in these offline functions.

## Checks and remaining work

The sample integrity command checks the exact ERD key sets, publication linkage,
unique fixture UUIDs, 48 sequential verses, 16 exact chunk ranges, source/text hashes,
derived citation links, assigned processing IDs and null ungenerated embeddings.
Four synthetic parser tests and 15 citation/chunking tests pass. Lint and direct
TypeScript checking pass. No full Next.js build, live app/database check, secrets
inspection, paid API calls, embeddings, schema changes or database writes occurred.
Personal review remains TODO; retrieval/generation remain separate future work.
