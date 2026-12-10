# Development database

Migrations live in [migrations/](migrations/). Never edit applied historical SQL.
The configured development project is `ccvxbezixnmbphxnvhur`.

## Current schema

- `publications`: whole scripture work per language/edition, one BYU speech, or
  one Church HTML content page. No scripture book/chapter fields.
- `content_chunks`: publication ID, optional scripture `book`/`chapter`, inclusive
  verse/paragraph range and anchors, SHA-256, processing IDs, 1536-dimensional
  vectors and lifecycle timestamps. No passage text.
- Active uniqueness: publication/book/chapter/chunking version/start/end;
  NULLS NOT DISTINCT covers non-scripture rows too.
- `search_chunks`: service-role-only compatible vector search with source filters.
- `import_corpus`: service-role-only, fixed-search-path atomic complete-page import.
  Exact repeats are no-ops; conflicting IDs fail; replacement pages retire old chunks.

RLS stays enabled. Browser roles have no table or RPC access. Service role has
select/insert table grants, not general update/delete; the restricted importer
performs retirement as its owner. Never expose its key to the browser.

## Migration and checks

From `frontend`:

```powershell
npm run test:corpus:database
npm run db:migrate:corpus -- --check
npm run db:migrate:corpus -- --run
npm run verify:corpus
```

The first command uses disposable Docker Postgres/pgvector without credentials.
`--check` is read-only. `--run` applies the new migration and records its exact SQL
in development migration history, in the same transaction. It refuses a blind
repeat once history reports the migration applied. An uncertain CLI failure must
be investigated with `--check`, not automatically retried.

The work-level migration snapshots fingerprints of every existing chunk's ID,
vector and non-location metadata, moves book/chapter to chunks, repoints scripture
publications, then checks preservation before committing. The new runtime and
migration must roll out together: chapter-shaped sample clients are obsolete.

On 2026-12-08, local migration tests passed for all Standard Works; development
migration completed with **2 publications, 2,299 active vectors, zero missing
scripture locators**. No embeddings were regenerated. Original Moroni 7 text and
parser provenance remain intact; acquisition differences are described in
[ERD notes](../docs/erd/README.md).

`verify:corpus` compares every hosted chunk's metadata with the retained artifacts,
resolves every passage/hash using the new catalog, and tests hosted vector search
with an existing vector. No OpenAI calls, generation, or writes occur.

## Ingestion

Use [the shared ingestion command](../frontend/src/server/ingestion/README.md), not
the removed sample/BOM import scripts. CLI database transport loads the configured
development environment at runtime, never displays secrets, and submits SQL via
a temporary file. Inputs are JSON-escaped with standard-conforming strings.

Historical migrations and tests intentionally retain the original sample schema:
they document evolution and exercise old fixtures only in disposable databases.
They are not setup instructions for rewriting the current hosted corpus.
