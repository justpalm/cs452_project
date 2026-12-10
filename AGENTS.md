# Agent instructions

## Scope and authorization

- Corpus: scriptures (Standard Works) and BYU Speeches only. General Conference,
  manuals and other collections are excluded. Citation URLs do not authorize imports.
- Course AI use and source-processing permission were confirmed by the user
  (2026-12-05); do not ask again for authorized work. This is their attestation,
  not an independently verified license. Preserve attribution and student review.
- Every new material import must use the installed `import-source-material` skill:
  collection → validation → preparation → embedding → persistence → retrieval.
  Adapt parsers/grouping to each source; the skill does not expand authorization.
- Completed paid embeddings/imports are not permission to repeat them. Reuse
  retained vectors/query caches; preserve original preparations and source snapshots.
  New paid runs, network ingestion and database mutations must fit the user's task.
  See [authorization/stage summary](docs/decisions.md#authorization-and-retained-artifacts)
  before those operations. This documentation cleanup authorizes none of them.
- Never inspect/display secrets or commit environment files, downloaded corpora or
  embeddings. Authorized commands may load configured credentials at runtime.

## Implementation and verification

- One full-stack Next.js App Router application in [frontend/](frontend/), using
  React/TypeScript, Tailwind, shadcn/ui, Supabase/pgvector and Vercel AI SDK.
  Keep routes thin; backend logic belongs in [src/server/](frontend/src/server/),
  protected by `import "server-only"`. Test ingestion, retrieval and generation independently.
- Read relevant code first; preserve user edits; keep changes bounded and reviewable.
  Plan/explanation-only requests do not authorize file edits. Explain key choices
  plainly and ask only about consequential unresolved requirements.
- Validate inputs, parameterize queries, handle errors and verify unfamiliar APIs.
  Test requirements/edge cases; never weaken tests, hide failures or alter instructor tests.
  Reassess after two or three unsuccessful fixes.
- Follow [setup/checks](README.md#verify). From `frontend`: `npm run lint`,
  `npm run typecheck`, `npm test`, `npm run build` for application changes;
  use applicable subsystem checks. For docs-only changes, check links/diff instead.
  Report actual results and gaps; do not imply historical checks ran this session.
- After file changes, append date, tool, task, affected files (including deletions)
  and `Review: TODO` to [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md). Never fill in student
  review. Start created/changed TypeScript files with
  `// AI-assisted: see AI-ATTRIBUTION.md`; include `[agent-assisted]` if asked to commit.

## Read only what the task needs

Do not bulk-read all documentation at startup or follow every link recursively.

- Setup/commands: [README](README.md).
- Planning/progress: [roadmap](docs/roadmap.md); update current milestone, completed
  work, architectural decisions, blockers and next steps from verified evidence.
  Keep it separate from the [daily class log](log.md).
- Architecture/import/retrieval changes: [decisions](docs/decisions.md), then the
  relevant subsystem runbook linked there.
- Database entities, record examples or migrations: read the
  [current ERD PDF](docs/erd/ERD%20Diagram%20Gospel%20Library%20AI%20%282%29.pdf)
  first and its [snapshot notes](docs/erd/README.md). The user confirmed this design
  on 2026-12-08: do not reopen ERD selection. Reconcile implementation differences
  only in a scoped implementation task. Do not add chunk passage text, PDF-page
  metadata, duplicated publication fields or derived display labels.
- Historical research only: [project background](https://chatgpt.com/g/g-p-6b0df6c1b48c8191bdb2de51c9080a28-gospel-library-app/project)
  and [shared roadmap](https://chatgpt.com/share/e/6b11ae63-1db0-83ea-95da-a65a143c4b37).
  Use an authenticated browser when relevant; if required context is inaccessible,
  ask for the relevant conversation rather than guessing. Local design/progress
  docs suffice for ordinary work; no routine login or external-history review.

Collaboration conventions adapted from Jerod W. Wilkerson, *Best Practices for
Programming with AI Agents: Getting Started with Task Delegation* (October 2026).
