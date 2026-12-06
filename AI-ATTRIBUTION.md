# AI attribution log

This log records AI-assisted work separately from the development roadmap and
daily class project log. Review fields belong to the student and remain `TODO`
until the work has been reviewed personally.

## 2026-12-03: Clarify source scope and review retrieval design

- Tool: OpenAI Codex.
- Task: Review the ERD and earlier URL discussions; record that the project is
  limited to scriptures and BYU Speeches, with small passage chunks and
  URL-based content access as the current direction.
- Files changed: [AGENTS.md](AGENTS.md), [README.md](README.md),
  [docs/decisions.md](docs/decisions.md), [docs/roadmap.md](docs/roadmap.md), and
  [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Evidence: Read all 12 Lucidchart canvas items and the project conversations
  Linking Specific Page Content, Scripture Link Generation, and Generate BYU
  Links. The earlier conversations' source-site claims were not independently
  reverified during this review.
- Validation: Reviewed the documentation diff and checked whitespace. No schema,
  database, application code, or Lucidchart entities were changed; application
  checks were not rerun for this documentation-only task.
- Review: TODO

## 2026-12-03: Project foundation (retrospective entry)

- Tool: OpenAI Codex, with Next.js and shadcn/ui scaffolding tools.
- Task: Establish the Gospel Library AI project foundation using Next.js,
  TypeScript, Tailwind CSS, shadcn/ui, Supabase, and Vercel AI SDK. Record the
  selected architecture, roadmap, ERD observations, setup instructions, and
  unresolved implementation questions.
- Evidence and limits: Reconstructed from the existing [roadmap](docs/roadmap.md),
  [architecture decisions](docs/decisions.md), [setup guide](README.md), and file
  inventory. The earlier implementation conversation is not available in this
  session, so exact authorship and the sequence of edits need confirmation.
  The inventory below includes framework-generated and tool-generated files;
  it does not claim that Codex manually authored every line.
- Files associated with the recorded foundation work (all currently untracked;
  original creation/edit history requires review):
  - [.gitignore](.gitignore)
  - [AGENTS.md](AGENTS.md)
  - [README.md](README.md)
  - [database/README.md](database/README.md)
  - [database/migrations/README.md](database/migrations/README.md)
  - [database/seeds/README.md](database/seeds/README.md)
  - [docs/decisions.md](docs/decisions.md)
  - [docs/roadmap.md](docs/roadmap.md)
  - [frontend/.env.example](frontend/.env.example)
  - [frontend/.gitignore](frontend/.gitignore)
  - [frontend/AGENTS.md](frontend/AGENTS.md) (Next.js-generated instructions)
  - [frontend/README.md](frontend/README.md)
  - [frontend/components.json](frontend/components.json)
  - [frontend/eslint.config.mjs](frontend/eslint.config.mjs)
  - [frontend/next.config.ts](frontend/next.config.ts)
  - [frontend/package.json](frontend/package.json)
  - [frontend/package-lock.json](frontend/package-lock.json)
  - [frontend/tsconfig.json](frontend/tsconfig.json)
  - [frontend/public/README.md](frontend/public/README.md)
  - [frontend/src/app/api/health/route.ts](frontend/src/app/api/health/route.ts)
  - [frontend/src/app/globals.css](frontend/src/app/globals.css)
  - [frontend/src/app/icon.svg](frontend/src/app/icon.svg)
  - [frontend/src/app/layout.tsx](frontend/src/app/layout.tsx)
  - [frontend/src/app/page.tsx](frontend/src/app/page.tsx)
  - [frontend/src/components/health-check.tsx](frontend/src/components/health-check.tsx)
  - [frontend/src/components/ui/button.tsx](frontend/src/components/ui/button.tsx)
  - [frontend/src/components/ui/card.tsx](frontend/src/components/ui/card.tsx)
  - [frontend/src/features/README.md](frontend/src/features/README.md)
  - [frontend/src/lib/utils.ts](frontend/src/lib/utils.ts)
  - [frontend/src/server/README.md](frontend/src/server/README.md)
  - [frontend/src/server/db/client.ts](frontend/src/server/db/client.ts)
  - [frontend/src/server/generation/README.md](frontend/src/server/generation/README.md)
  - [frontend/src/server/ingestion/README.md](frontend/src/server/ingestion/README.md)
  - [frontend/src/server/retrieval/README.md](frontend/src/server/retrieval/README.md)
- Validation previously recorded: Lint, typecheck, production build, offline
  dependency-plan validation, and browser/server health checks passed according
  to the roadmap. These checks were not rerun while reconstructing this entry.
  Application-to-database connectivity remains unverified by those checks.
- Review: TODO

## 2026-12-03: Supabase MCP configuration and verification

- Tool: OpenAI Codex, bundled Codex CLI, browser tools, and Supabase MCP.
- Task: Add the Supabase MCP server for project `ccvxbezixnmbphxnvhur`, start
  OAuth authentication, and verify that the connection works.
- Work performed: Located the CLI bundled with the VS Code extension because
  `codex` was not on the terminal PATH. Added the global `supabase` server with
  the user-provided project URL and feature list. The add command started OAuth,
  and Codex opened the authorization page for the user to complete sign-in.
- Files changed: Codex configuration outside the repository, managed by the CLI.
  No repository files were changed during MCP setup. Credentials and tokens
  are intentionally not recorded here.
- Validation: The CLI listed the server as enabled with OAuth. A subsequent
  authenticated `get_project_url` MCP call succeeded and returned
  `https://ccvxbezixnmbphxnvhur.supabase.co`. This confirms the MCP connection;
  it does not establish application database connectivity or completed migrations.
- Remaining scope: Optional Supabase Agent Skills were not installed.
- Review: TODO

## 2026-12-03: Create the attribution log

- Tool: OpenAI Codex.
- Task: Update AI attribution through the current point in the project.
- Files changed: [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md) (new file).
- Work performed: Created this log, reconstructed the foundation entry from
  existing project records, and documented the MCP work directly observed in
  this conversation. Left personal review fields incomplete for the student.
- Validation: Checked the listed repository file paths and reviewed the log
  for unsupported completion claims and credential disclosure. No application
  code was changed; application checks were not rerun for this documentation task.
- Review: TODO

## 2026-12-03: Connect the GitHub remote

- Tool: OpenAI Codex and Git CLI.
- Task: Connect this local project to the user-provided GitHub repository.
- Files changed: Local Git configuration (managed by Git) and
  [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Work performed: Added `origin` pointing to
  `https://github.com/justpalm/cs452_project.git`.
- Validation: `git ls-remote` reached the repository and found its existing
  `main` branch. `git remote -v` confirmed the fetch and push URLs. No commits,
  pulls, merges, or pushes were performed; local files remain uncommitted.
- Review: TODO

## 2026-12-03: Integrate the existing GitHub history

- Tool: OpenAI Codex and Git CLI.
- Task: Resolve the rejected push by integrating the existing GitHub history
  with the locally committed application foundation and retrying the push.
- Files changed: [README.md](README.md),
  [docs/project-proposal.md](docs/project-proposal.md) (new file), and
  [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md). The existing GitHub class log,
  [log.md](log.md), was brought into the local working tree unchanged.
- Work performed: Fetched `origin/main` and identified independent histories.
  Merged both histories, resolving the README conflict by keeping the local
  setup guide and preserving the remote proposal verbatim in its own document.
  Added links from the setup guide to the original proposal and current decisions.
- Validation: Checked that both original branch tips are ancestors of the merge,
  the proposal and class log match the remote originals, and the merge contains
  no conflict markers or whitespace errors. No application code was changed.
  Push and synchronization results are reported in the accompanying session.
- Review: TODO

## 2026-12-03: Add a repository directory tree

- Tool: OpenAI Codex.
- Task: Append a directory tree to the repository layout documentation.
- Files changed: [README.md](README.md) and
  [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Work performed: Added a tree of the main directories and selected files,
  noting omitted local/generated files and the modules that contain only guidance.
- Validation: Compared tree entries with the current filesystem and checked
  the diff for whitespace errors. No application code was changed.
- Review: TODO

## 2026-12-03: Enable PostgreSQL vector support and verify app connectivity

- Tool: OpenAI Codex, Supabase MCP, browser tools, and npm validation commands.
- Task: Set up PostgreSQL/pgvector in the existing Supabase project, verify
  known vector comparisons without permanent test data, and connect the Next.js
  server to the database following the explained setup plan.
- Files changed:
  - [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
  - [README.md](README.md).
  - [database/README.md](database/README.md).
  - [database/migrations/README.md](database/migrations/README.md).
  - [database/migrations/20261204062616_enable_pgvector.sql](database/migrations/20261204062616_enable_pgvector.sql) (new file).
  - [database/tests/pgvector.sql](database/tests/pgvector.sql) (new file).
  - [docs/decisions.md](docs/decisions.md).
  - [docs/roadmap.md](docs/roadmap.md).
  - [frontend/src/server/db/health.ts](frontend/src/server/db/health.ts) (new file).
  - [frontend/src/app/api/health/database/route.ts](frontend/src/app/api/health/database/route.ts) (new file).
  - [frontend/src/components/health-check.tsx](frontend/src/components/health-check.tsx).
  - [frontend/src/app/page.tsx](frontend/src/app/page.tsx).
  - Local-only `frontend/.env.local` (new file, ignored): project URL and active
    publishable key. No privileged credentials were used or recorded here.
- External changes: Applied migration `20261204062616` to Supabase development
  project `ccvxbezixnmbphxnvhur`. Following the Supabase connector's setup guidance,
  installed Supabase's `supabase-postgres-best-practices` skill globally under
  `C:/Users/palme/.agents/skills/` and read its applicable security guidance.
- Work performed: Enabled pgvector 0.8.2 in `extensions`, added a fixed read-only
  SQL readiness function with caller privileges and explicit execute grants,
  implemented an uncached server readiness endpoint with a five-second database
  request timeout, and connected the home-page button to that endpoint. Added
  SQL checks and updated setup, architecture, and verified progress records.
- Validation: Lint, typecheck, and production build passed. SQL tests as `anon`
  verified cosine distances 0/1/2, Euclidean distance 5, and nearest-vector
  ordering without persistent fixtures. Production readiness returned generic
  HTTP 503 without environment configuration and HTTP 200 with the project
  configuration; server liveness stayed HTTP 200. Browser button displayed the
  successful database/vector check. Git confirms the local environment is ignored.
- Limits: No application tables, authentication policies, source data ingestion,
  embedding model selection, retrieval feature, or generation were implemented.
- Review: TODO

## 2026-12-03: Summarize AI collaboration practices

- Tool: OpenAI Codex.
- Task: Replace routine reading of the AI best-practices PDF with concise,
  project-specific agent guidance and update the root agent instructions.
- Files changed: [docs/ai-collaboration.md](docs/ai-collaboration.md) (new file),
  [AGENTS.md](AGENTS.md), and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Work performed: Read the 22-page guide, summarized its collaboration, review,
  verification, debugging, learning, and attribution practices, and linked the
  summary from the root instructions. Left the source PDF in place pending
  the student's confirmation of deletion.
- Validation: Compared the summary with the source guide, checked local links,
  and checked the task diff for whitespace errors. Documentation only; no
  application checks were needed or run.
- Review: TODO

## 2026-12-03: Verify database setup attribution coverage

- Tool: OpenAI Codex.
- Task: Ensure the completed PostgreSQL/pgvector setup work is recorded in the
  attribution log at the student's request.
- Files changed: [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Work performed: Confirmed the existing "Enable PostgreSQL vector support and
  verify app connectivity" entry records the migration, SQL tests, server and
  interface changes, local environment setup, documentation, external Supabase
  changes, validation results, and implementation limits. Preserved that entry
  and its pending student review without duplicating its implementation claims.
- Validation: All 12 file links in that entry resolve. No application or database
  changes were made, and the previously recorded checks were not rerun.
- Review: TODO

## 2026-12-03: Consolidate AI collaboration instructions

- Tool: OpenAI Codex.
- Task: Put concise collaboration rules directly in the root agent instructions
  and remove the separate summary and source PDF, as authorized by the student.
- Files changed: [AGENTS.md](AGENTS.md), [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md),
  docs/ai-collaboration.md (deleted), and
  Best_Practices_for_Programming_with_AI_Agents-Getting_Started_with_Task_Delegation.pdf
  (deleted).
- Work performed: Condensed the guidance into six standing bullets covering
  learning, scope, security, verification, debugging, and attribution. Preserved
  the guide's author/title credit and removed the extra reading requirement.
- Validation: Checked the instruction diff for whitespace errors, confirmed both
  obsolete files are absent, and checked for references outside historical logs.
  No application code changed; application checks were not run.
- Review: TODO

## 2026-12-03: Edit ERD review notes in Lucidchart

- Tool: OpenAI Codex and authenticated integrated browser.
- Task: Edit the existing Lucidchart ERD through the browser using the preceding
  review, preserving unresolved design choices as proposals.
- External artifact changed: ERD Diagram Gospel Library AI, document
  `766fadc5-84b4-46b8-a967-a885f66e4807`, Page 1. Updated the preliminary-scope,
  proposed-constraints, and URL-retrieval notes. All six entity boxes retain
  their original fields; no database changes were made.
- Files changed: [docs/decisions.md](docs/decisions.md),
  [docs/roadmap.md](docs/roadmap.md), and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Validation: Reloaded Lucidchart and read all 12 canvas items, confirming the
  three updated notes persisted and the six entity definitions were preserved.
  Checked documentation whitespace; application checks were not applicable.
- Review: TODO

## 2026-12-03: Edit ERD entity fields directly

- Tool: OpenAI Codex and authenticated integrated browser.
- Task: Apply the ERD refinements to the actual entity boxes, as requested after
  the initial annotation-only edit.
- External artifact changed: Lucidchart document
  `766fadc5-84b4-46b8-a967-a885f66e4807`, Page 1. Expanded PUBLICATIONS from
  seven to 13 fields, CONTENT_CHUNKS from five to 17 fields, and MESSAGES from
  five to six fields. Updated the constraints and retrieval notes to match.
  USERS, CONVERSATIONS and CITATIONS retain their existing rows.
- Files changed: [docs/decisions.md](docs/decisions.md),
  [docs/roadmap.md](docs/roadmap.md), and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Validation: Reloaded Lucidchart and read all 12 canvas items; confirmed the
  new entity fields and revised notes persisted. Checked documentation
  whitespace. No application code or database changes; application checks were
  not run. Visual layout was not independently verified by screenshot.
- Review: TODO

## 2026-12-03: Simplify chunk fields and explain the ERD

- Tool: OpenAI Codex and authenticated integrated browser.
- Task: Explain the publication/chunk design shown by the user and remove
  redundant fields directly from Lucidchart.
- External artifact changed: Lucidchart document
  `766fadc5-84b4-46b8-a967-a885f66e4807`, Page 1. Reduced CONTENT_CHUNKS from
  17 to 13 fields by removing section_reference, locator_type, chunk_index and
  embedding_dimensions. Updated constraints and retrieval notes to derive
  labels, units and ordering and use fixed vector dimensions. Preserved all
  other entities. Documented the whole-unit locator assumption and limitations.
- Files changed: [docs/decisions.md](docs/decisions.md),
  [docs/roadmap.md](docs/roadmap.md), and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Validation: Reloaded Lucidchart and read all 12 canvas items, confirming the
  simplified entity and matching notes persisted. Checked documentation
  whitespace. No database or application code changed; application checks
  were not run. Visual layout was not independently verified by screenshot.
- Review: TODO

## 2026-12-03: Save Daily Project Logger skill locally

- Tool: OpenAI Codex with skill-creator.
- Task: Install the user-provided Daily Project Logger skill as a reusable personal Codex skill, preserving its contents exactly.
- Files changed: `C:/Users/palme/.codex/skills/daily-project-logger/SKILL.md` (created outside the repository) and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md) (appended).
- Validation: Confirmed matching SHA-256 hashes for the supplied and installed skill. Inspected required name and description frontmatter. The bundled validator could not run because Python package PyYAML is unavailable.
- Review: TODO

## 2026-12-04: Record integer strategy and embedding identifiers

- Tool: OpenAI Codex.
- Task: Record the user's choice to keep parsing, chunking and embedding
  configuration references as integer identifiers with shared definitions.
- Files changed: [README.md](README.md), [docs/decisions.md](docs/decisions.md),
  [docs/roadmap.md](docs/roadmap.md), and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Work performed: Added the ingestion/indexing strategy documentation home,
  defined the purpose of each integer field and immutable ID mappings, and
  recorded unassigned settings and optional future lookup tables. Documented
  that Lucidchart still has the previously verified text field types; no browser,
  application code, database or migration changes were made in this task.
- Validation: Reviewed the documentation changes, checked local Markdown link
  targets and the new heading anchor, and ran a whitespace check. Application
  checks were not run for this documentation-only task.
- Review: TODO

## 2026-12-04: Reserve strategy registry space in the README

- Tool: OpenAI Codex.
- Task: Provide a dedicated place to record each integer parsing, chunking and
  embedding identifier and its definition.
- Files changed: [README.md](README.md), [docs/decisions.md](docs/decisions.md),
  and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Work performed: Added separate parsing, chunking and embedding registry
  tables with explicit unassigned placeholders and candidate grouping rules.
  No model, numeric ID or extraction strategy was finalized.
- Validation: Reviewed the registry sections, verified their heading anchors
  and current documentation links, and checked whitespace. A broader link scan
  also found a pre-existing historical attribution link to the previously
  deleted docs/ai-collaboration.md; that historical entry was preserved.
  Application checks were not run for these documentation-only changes.
- Review: TODO


## 2026-12-04: Update daily project log

- Tool: OpenAI Codex with daily-project-logger.
- Task: Record verified December 4 documentation work in the class project log; preserve historical entries and leave hours for the student.
- Files changed: [log.md](log.md) and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md) (appended).
- Validation: Reviewed the local README, roadmap, attribution records, Git history and target diff; checked whitespace and preserved the existing log bytes. Application checks do not apply to this Markdown-only update.
- Review: TODO


## 2026-12-04: Resolve diverged main branch

- Tool: OpenAI Codex with sync workflow.
- Task: Merge origin/main into local main after a non-fast-forward push rejection, preserving existing commits and both dated log entries.
- Files changed: [log.md](log.md) (merge resolution) and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md) (appended).
- Validation: Confirmed the remote December 3 entry and 2.5 hours and local December 4 entry are preserved; checked conflict markers and whitespace. No application code changed during the merge; application checks were not rerun.
- Review: TODO

## 2026-12-04: Log foundation revalidation and interface handoff

- Tool: OpenAI Codex with daily-project-logger.
- Task: Update the daily class log using verified activity from this chat only.
- Files changed: [log.md](log.md) and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Work performed: Added foundation revalidation results and the new-chat interface handoff to the existing December 4 section, preserving prior bullets and hours. Did not claim interface implementation or review of unavailable project conversations.
- Validation: Re-read the updated log and reviewed the diff and whitespace. Application checks were not rerun for this documentation-only update; the log records checks actually completed earlier in this chat.
- Review: TODO

## 2026-12-04: Configure per-burst daily logging sessions

- Tool: OpenAI Codex with skill-creator.
- Task: Update the personal daily-project-logger skill to record separate work bursts on an existing date as successive sessions, following the user's log format.
- Files changed: C:/Users/palme/.codex/skills/daily-project-logger/SKILL.md (outside the repository) and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Work performed: Replaced same-date consolidation with successive session entries, separate hours placeholders, preserved historical content, and retry/correction deduplication. Read but did not edit the user's existing session headings or hours in [log.md](log.md).
- Review: TODO

## 2026-12-05: Record daily progress and prepare requested Git publication

- Tool: OpenAI Codex with daily-project-logger, commit, and sync skills.
- Task: Record verified December 5 citation preparation and planning from the adjacent interface worktree, preserving all existing log entries and hours; stage, commit, and push the authorized worktree changes.
- Files changed: [log.md](log.md) and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md) (appended). No deletions.
- Validation: Read local Git history, working-tree diffs, and the interface worktree's progress and attribution records. Reviewed the resulting Markdown diff and whitespace. Application checks were not rerun for this documentation-only update; today's log distinguishes recorded validation from fresh execution. No unavailable ChatGPT project history was reviewed. Hours remain for the student to enter.
- Review: TODO
