# Development roadmap

## Current milestone

Milestone 1: project foundation.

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

## Architectural decisions

Use one Next.js application for React pages, HTTP routes, and server modules.
Use Supabase/PostgreSQL with pgvector for the planned persistence and retrieval
layer. Detailed rationale and unresolved schema choices are in
[decisions.md](./decisions.md).

## Blockers

Live database connectivity requires a Supabase project URL and publishable key.
The database schema, authentication policies, and embedding configuration still
need implementation decisions. Local application startup does not require keys.

## Next steps

1. Configure the intended Supabase project and decide the Auth/profile relationship.
2. Resolve the first migration's schema and access policies against the ERD.
3. Apply migrations to a development database and verify connectivity.
4. Complete the interface milestone using explicit mock data.
5. Prove ingestion and retrieval on a small permitted dataset.
6. Connect generation to retrieved passage text and source citations.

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

Milestone 1 remains incomplete until live database connectivity has been verified.

This roadmap is separate from the daily class project log. Record verified work
and explicit user reports; do not mark planned features complete.
