# Gospel Library AI

A source-grounded study app for scriptures (Standard Works) and BYU Speeches.
The first workflow is Balanced mode: an answer summary with verifiable citations.
Stack: Next.js App Router, React/TypeScript, Tailwind, shadcn/ui, Supabase/pgvector
and Vercel AI SDK. Next.js hosts both frontend and server; no separate backend.

## Run locally

Requires Node.js 24 LTS and npm. From the repository root:

```powershell
cd frontend
npm ci
# First setup only; do not overwrite an existing local configuration:
Copy-Item .env.example .env.local
npm run dev
```

Open <http://localhost:3001> (the configured development port).
The UI and `/api/health` load without credentials; grounded chat requires local
server configuration and retained source artifacts, which are not committed.
Set `OPENAI_API_KEY`, Supabase connection settings and `SUPABASE_SERVICE_ROLE_KEY`
in ignored `frontend/.env.local`, then restart the server.
Never expose provider/service keys in browser code or `NEXT_PUBLIC_*` variables.
Missing service-role configuration fails explicitly, with no old-sample fallback.
New questions can incur embedding/generation/screening charges.

At `/status`, **Check database connection** verifies SQL and known pgvector
distances. `/api/health` is liveness only; `/api/health/database` checks readiness
and returns 503 for configuration/connectivity/vector failures. See
[database setup](database/README.md) for migrations and prerequisites.

## Verify

From [frontend/](frontend/), for application changes:

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

`npm start` serves a completed production build. Tests use Node 24's native
TypeScript/test support; `react-server` enables server-side command execution,
not client access to server-only modules. Run relevant Python, artifact or SQL
checks from the subsystem runbooks when changing those areas. Documentation-only
changes need link/diff checks, not paid operations or application builds.

### Grounded chat smoke check

With runtime configuration and retained sources available, try:

- “How does Moroni define charity as the pure love of Christ?”
- “Can I experience joy while I am still experiencing sorrow?”
- “How can following Jesus Christ change my heart?”
- Unsupported control: “What temperature should I use to bake sourdough bread?”

Check screened clickable citations or an insufficient-evidence response, source
filters, visible cancellation/retry/error states and history across refreshes.
History is browser-local, not account-synced; filters affect new requests only.
Successful smoke checks are not broad accuracy evidence. Current validation and
runtime gaps are in the [roadmap](docs/roadmap.md).

## Current scope

Last recorded hosted verification: full Book of Mormon plus Dieter F. Uchtdorf's
2025-04-15 *Joyfully Receive the Unexpected Messiah*: **240 publications / 2,299
chunks**. Passage text is resolved from hash-pinned local snapshots, not stored
in corpus tables. Browser roles cannot read/write those tables.

D&C, Pearl of Great Price and KJV have a retained offline preparation plan;
their import/live-search availability is **not verified**. The broader BYU
collection, study aids and JST appendix are not included. Authentication,
cross-device history and production source distribution remain future work.

## Ingestion and indexing strategy

The executable [registry](frontend/src/server/ingestion/registry.ts) owns exact
parser, chunker and embedding definitions; do not duplicate its tables here.
Chunks reference independent immutable positive-integer configuration IDs.
Reject unknown IDs; never redefine/reuse assigned ones. Matching dimensions
alone do not prove query/passage compatibility.

Scriptures use three whole verses; BYU groups whole paragraphs to at least 800
Unicode code points, restarting at headings. Special scripture prose uses its
own paragraph policy. Short final groups remain; no overlap, splitting or
truncation in embedding inputs. OpenAI `text-embedding-3-small`, 1536 dimensions,
exact passage text and an enforced 8,000-token ceiling are implemented.
See [decisions](docs/decisions.md) for invariants and unresolved lifecycle choices.

Use the `import-source-material` skill for every new import. Reuse completed
vectors and query caches; preparation is not authorization for paid execution
or database writes. Operational commands and prerequisites belong in:

- [Ingestion runbook](frontend/src/server/ingestion/README.md): coordinator,
  token/vector validation, offline rehearsal and explicit paid sample safeguards.
- [Moroni sample](docs/moroni-7-sample.md) and [Uchtdorf sample](docs/uchtdorf-sample.md):
  pinned extraction, preparation and integrity checks.
- [Remaining-scripture workflow](docs/scripture-expansion.md): collection,
  exclusions, offline plan, provenance and pending import stages.
- [Database runbook](database/README.md): migrations, access controls, atomic imports.
- [Retrieval runbook](frontend/src/server/retrieval/README.md): offline checks,
  live CLI, frozen evaluation, metrics and held-out restrictions.

`npm run citations:example` prints offline example links. Citation
[strategies](frontend/src/server/citations/service.ts) use canonical Book of Mormon
verse links and verified BYU URLs/real section anchors. Text fragments require one
exact uniquely matched paragraph in supplied visible page text, are browser-dependent,
and return explicit section/full-speech alternatives. They are not backend locators
or content-access permission; do not invent slugs/anchors or infer live verification.

## Repository guide

- [Agent instructions](AGENTS.md): compact project rules and task-specific reading map.
- [Roadmap](docs/roadmap.md): current progress, historical verification, next steps.
- [Decisions](docs/decisions.md): architecture, authorization stages and open questions.
- [ERD notes](docs/erd/README.md): authoritative design and implementation mismatch.
- [Application](frontend/): pages, components, features and thin API routes.
- [Server modules](frontend/src/server/README.md): database, ingestion, retrieval, generation.
- [Attribution](AI-ATTRIBUTION.md) and [class log](log.md): append-only review/activity history,
  not startup reading. [Original proposal](docs/project-proposal.md): historical goals,
  superseded where current scope/decisions differ.
