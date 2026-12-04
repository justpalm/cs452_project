# Development roadmap

## Current milestone

Milestone 1: project foundation. Its frontend/server/database connectivity
completion criterion has now been verified. Milestone 2 (interface) has not started.

## Completed work

- Reviewed the shared roadmap and the ERD's six entities and design notes.
- Recorded the selected stack and the adapted single-application structure.
- Initialized the local Git repository on `main` (no commit or remote yet).
- Created the Next.js/React/TypeScript application with Tailwind and shadcn/ui.
- Installed Supabase and Vercel AI SDK dependencies and added an optional,
  server-only database client factory.
- Added a startup page, an interactive server check, environment examples,
  migration/seed locations, and ingestion/retrieval/generation boundaries.
- Protected secrets, dependencies, build outputs, and local datasets from Git.
- Connected the existing development Supabase project and enabled pgvector 0.8.2.
- Applied the versioned extension/readiness migration and verified vector distances
  and nearest-neighbor ordering as the anonymous application role.
- Added a server-only database readiness check and a home-page connection button;
  verified browser-to-server-to-PostgreSQL communication without stored test data.

## Architectural decisions

On 2026-12-04, recorded the user's choice to retain parsing, chunking and
embedding configuration references as positive integer IDs on each chunk.
Definitions belong in a shared immutable registry documented in the
[README](../README.md#ingestion-and-indexing-strategy), with shared code
configuration when ingestion is implemented. IDs/settings remain unassigned;
lookup tables are optional. This is documentation only: the last verified
Lucidchart field types are text and need updating before schema implementation.
No application tables, migrations, ingestion code or milestone status changed.

ERD edits on 2026-12-03: updated PUBLICATIONS (13 fields), CONTENT_CHUNKS
(13 fields after redundancy cleanup) and MESSAGES (six fields) directly in Lucidchart, including
structured references, locator/version metadata and message ordering. Updated
the design notes and verified all 12 canvas items after reloading. No application
tables or migrations were changed. Before implementation, settle embedding
configuration, BYU paragraph parsing, source permissions and Auth/RLS; translate
the diagram's source/range/uniqueness rules into database constraints. This work
does not complete an ingestion or persistence milestone.

The redundancy review removed generated chunk labels, derived locator type,
chunk ordering index and per-row embedding dimensions. Display labels and order
come from publication metadata plus inclusive whole-verse/paragraph boundaries;
vector dimensions will be fixed at migration time. Updated entity rows and notes
persisted after reloading Lucidchart. Sub-unit splitting requires finer locators.

The source corpus is limited to scriptures (the Standard Works) and BYU Speeches,
as confirmed by the user on 2026-12-03. Three-verse scripture chunks and
two-paragraph speech chunks are candidates to evaluate. URL-based passage
fetching is the current direction; exact locators and content-change handling
remain unresolved. These are design decisions, not implemented ingestion.

Use one Next.js application for React pages, HTTP routes, and server modules.
Use Supabase/PostgreSQL with pgvector for the planned persistence and retrieval
layer. Detailed rationale and unresolved schema choices are in
[decisions.md](./decisions.md).

## Blockers

No blocker remains for the PostgreSQL/pgvector setup. Application tables,
authentication policies, and embedding configuration still need implementation
decisions before persistence and ingestion. Local application startup does not
require keys; database readiness does.

## Next steps

1. Build the interface milestone using explicit mock data.
2. Before adding application persistence, revisit the ERD and resolve the
   Auth/profile relationship, application tables, and row-level security policies.
3. Before ingestion, choose permitted source material, passage access, chunking,
   and an embedding model/dimensions; apply the corresponding schema migrations.
4. Prove ingestion and retrieval on a small permitted dataset.
5. Connect generation to retrieved passage text and source citations.

## Milestones

1. Foundation: frontend, backend, and database communicate.
2. Interface: users can interact with a simulated application.
3. Ingestion: permitted materials process and index consistently.
4. Retrieval: queries return relevant passages with valid references.
5. AI integration: answers include grounded summaries and clickable citations.
6. Evaluation: verify accuracy, performance, costs, and error handling.

## Verification

Verified on 2026-12-03:

- `npm run lint`: passed.
- `npm run typecheck`: passed.
- `npm run build`: passed; the home page, health endpoint, and icon compile.
- `npm ci --dry-run --ignore-scripts --offline`: passed dependency-plan validation.
- Production server smoke check: the home page renders and its check button
  reports a successful connection to `/api/health`.
- Browser fetch of `/api/health`: returned `status: ok` and the expected service.
- Confirmed `.env.local` and dependencies are ignored, while `.env.example` is visible to Git.

Additional verification on 2026-12-03 (America/Denver):

- `npm run lint`, `npm run typecheck`, and `npm run build`: passed after the
  database-readiness changes.
- Supabase recorded migration `20261204062616` (`enable_pgvector`). pgvector
  0.8.2 is installed in `extensions`.
- SQL tests as `anon`: identical/orthogonal/opposite cosine distances 0/1/2,
  Euclidean distance 5, and nearest-vector ordering passed. No fixtures persisted.
- Confirmed the readiness function uses caller privileges, an empty search path,
  and an explicit anonymous execute grant.
- Production server: `/api/health` returned 200 with missing database settings;
  `/api/health/database` returned a generic 503. With the development project's
  publishable configuration, readiness returned 200 with database and pgvector `ok`.
- Browser button reported "Database connected. Vector comparison checks passed."
- Confirmed the configured local environment file is ignored by Git.

Live database connectivity is verified. Application data persistence and AI calls
are not implemented or implied by this check.

This roadmap is separate from the daily class project log. Record verified work
and explicit user reports; do not mark planned features complete.
