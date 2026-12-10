# Collection and ingestion

## One workflow

From `frontend`, use `npm run ingest -- <options>`.

1. AI inspects the intended source and table of contents.
2. Develop/reuse a `WebsiteCollector` subclass.
3. Collect a bounded subtree and review the inventory, extracted text and failures.
4. Prepare whole-unit chunks and exact token counts.
5. Reuse saved vectors; explicitly embed missing inputs within a token budget.
6. Save the local text catalog and atomically import each complete source page.
7. Chat searches the database and resolves text from that catalog.

Fetching, embedding and storing are independent flags, not separate source-specific
scripts. Offline preview is the default. Nothing crawls during question answering.

## Commands

```powershell
# One-time migration of existing local artifacts; no network, spend, or DB writes:
npm run ingest -- --reuse-existing

# Download and preview a specific source:
npm run ingest -- --url "<source URL>" --fetch --max-pages 20

# Reuse cached pages; explicitly embed and store after reviewing the preview:
npm run ingest -- --url "<same URL>" --max-pages 20 --embed --max-tokens 10000 --store

# If embedding already completed, store without another paid request:
npm run ingest -- --url "<same URL>" --max-pages 20 --store
```

Use an actual inspected URL instead of the placeholders. BYU requires verified
`--date YYYY-MM-DD` and optionally `--author`; scriptures require `--edition`.
`--collection <lowercase-slug>` overrides the local grouping folder. Default folder
selection recognizes scriptures, BYU speeches, General Conference, Come Follow Me
and other Church manuals. Unknown options and duplicate flags fail.

`--max-pages` (1-2000) includes index pages. The inventory reports all discovered
links even when the limit prevents collecting all of them. Any fetch, extraction,
or limit failure blocks embedding and storage. A root inventory is not proof that
unlinked or unsupported content has been found.

## Responsibilities

- [collectors.ts](collectors.ts): abstract base owns bounded downloads, immutable
  content-addressed caches, sequential pacing and failure reports. Gospel Library,
  Scripture and BYU subclasses own discovery and extraction. Only credential-free
  HTTPS Church/BYU URLs are fetched; redirects are refused. English HTML only.
- [corpus.ts](corpus.ts): straightforward publication/page/chunk types, deterministic
  new IDs, chunk preparation and verified passage resolution. Reuses the original
  scripture/paragraph chunkers and embedding input checks.
- [ingest command](../../../scripts/ingest.mjs): orchestration and durable per-batch
  embedding checkpoints. One local ingestion lock prevents concurrent writers.
- [database migration](../../../../database/migrations/20261209010000_publication_works.sql):
  work-level scripture storage, restricted search/import functions, constraints.
- [embedding adapter](openai-embeddings.ts): unchanged OpenAI request/response checks.

Scripture chapters remain independent chunking boundaries. One publication spans a
whole Standard Work per language/edition. `book` and `chapter` belong to each chunk;
`start_unit` / `end_unit` are verses within that chapter. D&C uses section as chapter.
Collection is derived from the canonical publication URL, not duplicated on chunks.

A Church manual/collection's hierarchy remains in its local inventory. Each HTML
content page is a publication, like a speech; paragraph numbers are page-local.
No new database hierarchy or embedding table per source family is needed.

## Files, resumability and cost

All content and vectors are ignored under repository-root `data/`:

- `sources/<collection>/`: HTML cache records (URL, hash, fetch time) and reports.
- `embeddings/<collection>/<publication-id>/index.json`: real vector checkpoints.
- `catalog.json`: publication metadata, local collection-folder mapping and exact
  numbered text/anchors per page. Older text snapshots remain available by hash
  so a failed or partial import cannot invalidate previously indexed passages.

Successive pages of a scripture work share the same publication/cache. Completed
vectors are checked and reused. Provider calls use batches of up to 32; every
successful batch is checkpointed. `.pending` marks an uncertain provider call or
failed checkpoint. It deliberately blocks an automatic paid retry; investigate its
outcome before removing it. A stale `ingest.lock` likewise needs investigation
before removal. Do not rerun a paid request to fix a database import failure.

Each complete page is imported in one transaction (at most 100 chunks per page).
Exact repeats do nothing. Conflicting IDs fail. Changed page ranges retire prior
active chunks; saved identities/vectors are never overwritten or deleted. Current
chunkers are nonoverlapping; deliberate overlap needs a separate reviewed policy.
The source cache never silently refreshes: changed website content requires a
reviewed new snapshot, not deleting paid artifacts or bypassing an uncertain run.

New source previews are not automatically added to the searchable corpus. Runtime
needs the matching catalog plus completed imported vectors. Deploy the catalog with
the app, or configure a durable mounted `GOSPEL_CATALOG_PATH`.

## Existing corpus and historical fixtures

`--reuse-existing` validates/reorganizes the original 2,299 paid vectors and retains
the Moroni PDF extraction separately from the differing website extraction. It
writes the initial catalog only; do not use it to reset a catalog with new sources.
Original source files, null-vector preparation files and paid artifacts stay intact.

The original parsers, record shapes and fixture helpers remain only for meaningful
offline regression/evaluation tests. They are not the current runtime or import
contract. Removed obsolete live sample/BOM embedding/import commands; do not run
historical SQL fixtures against the development database.

Parser IDs 1-3 retain their original definitions in [registry.ts](registry.ts).
New HTML adapters: 4 = Gospel Library body paragraphs/headings/lists; 5 = reusable
BYU speech blocks; 6 = Standard Works chapter HTML verses. Assign a new ID when
extraction rules change. Cache hashes and original acquisition metadata stay local.
PDFs remain scripture-only; general PDF parsing is not part of the URL collector.
