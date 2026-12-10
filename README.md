# Gospel Library AI

A source-grounded study app built with Next.js App Router, TypeScript and Supabase
PostgreSQL/pgvector. Supported source families: all Standard Works, BYU Speeches,
and Church Gospel Library publications. **Indexed today:** the Book of Mormon
and one Dieter F. Uchtdorf speech, 2 publications / 2,299 chunks.

## Run locally

Use Node.js 24 LTS, npm, and Python for the retained PDF regression checks.

```powershell
cd frontend
npm ci
# On first setup only; do not overwrite an existing local configuration:
Copy-Item .env.example .env.local
npm run dev
```

Open <http://localhost:3001>. The dev launcher prefers the key in the local
configuration file over an inherited OpenAI key, without changing system settings.
Configure the existing OpenAI and Supabase settings
in ignored `frontend/.env.local`. API and service-role keys remain server-only;
never put them in `NEXT_PUBLIC_*` variables. `/status` contains database diagnostics.
Chat uses paid question embeddings and generation; tests and catalog preparation
are offline. Browser conversation history stays in that browser.

## Ingest material

[Ingestion guide](frontend/src/server/ingestion/README.md) describes the full workflow.
AI inspects a bounded source, develops/reuses a collector, then the repeatable
collector inventories and fetches it. Ingestion validates, chunks, embeds, and
stores it. Chat searches indexed material; it never crawls the website.

From `frontend`, restore/validate the current local catalog **without API calls**:

```powershell
npm run ingest -- --reuse-existing
```

This reads the original retained sources and paid artifacts, validates every
passage hash and vector, and writes organized copies plus `data/catalog.json`.
It does not alter the originals or write to the database. It is a one-time bridge
for the initial corpus, not a general import command; do not rerun it after adding
new sources because it reconstructs only the original corpus.

For a new source, preview a bounded collection:

```powershell
npm run ingest -- --url "https://www.churchofjesuschrist.org/study/manual/come-follow-me-for-home-and-church-old-testament-2026/001-conversion?lang=eng" --fetch --max-pages 1
```

Review the report and token count. The same command without `--fetch` uses cached
pages only. `--embed --max-tokens <budget>` explicitly allows paid embedding;
`--store` imports completed vectors. Flags compose into one command. BYU speeches
need their verified `--date YYYY-MM-DD`; scripture needs `--edition <edition>`.
Use the complete publication index when collecting a whole scripture work.
Do not use this workflow to re-embed the already indexed Book of Mormon.

Local artifacts are grouped under `data/embeddings/scriptures/`, `byu-speeches/`,
`general-conference/`, `come-follow-me/`, or `church-manuals/`. Collection folders
organize local files, not separate database tables. Text lives in the local catalog,
not Supabase; source snapshots remain in `data/sources/`. Keep `data/` backed up
and out of Git. Ingestion uses cached snapshots by default, not silent refreshes.

## Database and verification

[Database guide](database/README.md) covers migrations and access controls.
From `frontend`:

```powershell
npm run lint
npm run typecheck
npm test
npm run test:corpus:database
npm run build
```

The database test uses a disposable Docker PostgreSQL/pgvector container. It does
not load credentials. Historical sample tests retain the original fixture contracts;
obsolete live sample/BOM import and embedding commands have been removed.

```powershell
npm run db:migrate:corpus -- --check
npm run verify:corpus
```

These last commands access the configured development database read-only; verification
reuses a saved passage vector, not a paid question embedding. The applied migration
preserved all 2,299 IDs/vectors and consolidated 239 chapter publications into one
Book of Mormon work alongside the speech.

## Runtime source text

Retrieval resolves returned chunk locators against `data/catalog.json`, checks
metadata/processing configuration and exact hashes, and adds bounded neighbor
context. It does not load local embedding artifacts or invoke Python.
Next.js traces only the catalog into the chat server deployment, not vectors or
PDFs. An alternate mounted catalog can be selected with `GOSPEL_CATALOG_PATH`.
Rebuild/redeploy after ingestion if using the bundled catalog; ingestion on a
serverless ephemeral filesystem is not a durable ingestion service.

Citations validate chapter bounds and merge overlapping/adjacent supporting ranges
within the same source/book/chapter. Gaps, different chapters and different sources
stay separate. Only indexed material is searchable; collectors reject unsupported
page structures and report incomplete collections instead of silently embedding.

## Project references

- [Architecture decisions](docs/decisions.md)
- [Current roadmap](docs/roadmap.md)
- [ERD and reconciliations](docs/erd/README.md)
- [AI attribution and student review](AI-ATTRIBUTION.md)
- [Collection design discussion](docs/website-collection-conversation.txt)

### Lightweight browser smoke check

After UI/server workflow changes, run `npm run dev` from this worktree's `frontend`
and check <http://localhost:3001>: submit the example question, toggle a source,
check citation links, and refresh to confirm saved history returns without browser
errors. Stop an obsolete local Gospel Library server before starting this one;
shared-schema migrations can make a server from another checkout incompatible.
Live chat checks may incur normal question/generation charges, not corpus
re-embedding. Do not claim a UI pass based only on builds or direct RPC checks.
