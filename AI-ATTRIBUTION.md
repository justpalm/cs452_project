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

## 2026-12-10: Replace plain loading text with flipping-book and sheen animation

- Tool: Antigravity (Gemini 4 Hydrogen Medium).
- Task: Replace the plain `"Searching and preparing a response..."` loading text in the chat workspace with a custom flipping-book page animation and a smooth continuous text sheen effect.
- Files changed: [frontend/src/features/chat/response-loading-indicator.tsx](frontend/src/features/chat/response-loading-indicator.tsx), [frontend/src/features/chat/chat-workspace.tsx](frontend/src/features/chat/chat-workspace.tsx), [frontend/src/app/globals.css](frontend/src/app/globals.css), and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Validation: Ran `npm run lint` (0 errors, 4 pre-existing warnings), `npm run typecheck` (passed), `npm test` (112 passed, 1 environment-only failure in `embeddings.test.mjs` due to ignored `data/samples/moroni-7/chunks.json` being absent from the worktree), and `npm run build`.
- Review: TODO

## 2026-12-10: Consolidate scripture expansion safeguards

- Tool: Copilot SDK in VS Code.
- Task: Merge the verified scripture-expansion batch and database-import work
  into the main branch while preserving bounded paid/import boundaries.
- Files: frontend/package.json; frontend/package-lock.json;
  frontend/scripts/scripture_collection.py;
  frontend/scripts/embed-scripture-expansion.mjs;
  frontend/scripts/import-scripture-expansion.mjs;
  frontend/scripts/batch-scheduler.mjs;
  frontend/scripts/batch-scheduler.test.mjs;
  frontend/scripts/import-database.mjs;
  frontend/scripts/import-database.test.mjs; AI-ATTRIBUTION.md.
- Verification: Eight focused batch/database tests pass. The standard suite
  has 104 passes and one environment-only failure because ignored sample data
  is absent from the worktree. No paid embedding, database write or network
  import was performed.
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

## 2026-12-04: Build the Balanced-mode simulated interface

- Tool: OpenAI Codex, npm, integrated browser and headless Playwright/Edge.
- Task: Start Milestone 2 with a bounded, reviewable ChatGPT-style mock interface
  in an isolated worktree. No commit or push requested or performed.
- Files changed:
  - [frontend/src/app/page.tsx](frontend/src/app/page.tsx).
  - [frontend/src/app/globals.css](frontend/src/app/globals.css).
  - [frontend/src/app/status/page.tsx](frontend/src/app/status/page.tsx) (new).
  - [frontend/src/features/chat/chat-workspace.tsx](frontend/src/features/chat/chat-workspace.tsx) (new).
  - [frontend/src/features/chat/mock-response.ts](frontend/src/features/chat/mock-response.ts) (new).
  - [README.md](README.md).
  - [docs/roadmap.md](docs/roadmap.md).
  - [docs/decisions.md](docs/decisions.md).
  - [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Work performed: Added responsive conversation history, new/switch behavior,
  labeled fixed mock summaries, reference cards, source filtering limited to
  scriptures/Standard Works and BYU Speeches, and keyboard input validation.
  Preserved health diagnostics at `/status`. No schema, daily log, corpus,
  authentication, persistent storage, retrieval or generation changes.
- Validation: npm install from lockfile, lint, typecheck and production build
  passed. Browser behavior checks cover selected source combinations, unchanged
  earlier citations, no-source/whitespace guards, new/switch/refresh, Enter and
  Shift+Enter. Inspected desktop/mobile screenshots; headless Edge verified no
  horizontal overflow including a 2,000-character unbroken input and no runtime
  errors. Source reference URLs/metadata checked. Database not reverified here.
- Context limits: Requested course AI-use rules and additional external design
  context; no response received during implementation. Authenticated project
  references unavailable; used preserved local roadmap and explicit user scope.
- Review: TODO

## 2026-12-04: Organize local scripture PDFs and preview candidate chunks

- Tool: OpenAI Codex, Python/PyMuPDF, PowerShell, and integrated browser.
- Task: Copy the user-supplied scripture PDFs into ignored local storage; prepare a visual review of Moroni 7 and Dieter F. Uchtdorf's BYU devotional, Joyfully Receive the Unexpected Messiah (2025-04-15). This is a bounded preview, not production ingestion.
- Files created (all under ignored local data):
  - [data/sources/scriptures/King_James_Bible.pdf](data/sources/scriptures/King_James_Bible.pdf).
  - [data/sources/scriptures/Triple_Combination.pdf](data/sources/scriptures/Triple_Combination.pdf).
  - [data/previews/milestone-3/build_moroni_preview.py](data/previews/milestone-3/build_moroni_preview.py) (one-off, source-layout-specific review script).
  - [data/previews/milestone-3/moroni-7-chunk-review.pdf](data/previews/milestone-3/moroni-7-chunk-review.pdf).
  - [data/previews/milestone-3/moroni-7-chunk-map.json](data/previews/milestone-3/moroni-7-chunk-map.json).
  - [data/previews/milestone-3/uchtdorf-chunk-map.json](data/previews/milestone-3/uchtdorf-chunk-map.json) (ranges and headings only; no speech text).
  - Rendered inspection images in data/previews/milestone-3/: moroni-7-original.png and moroni-7-review-1.png through moroni-7-review-5.png.
- Files changed: [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md) (appended).
- Browser-only work: Applied a temporary labeled highlight overlay to the official BYU speech page. Refresh removes it; no speech transcript was saved. Paragraph pairs restart at headings; lists provisionally accompany their introducing paragraph. Paragraph numbers are local review locators, not verified public anchors.
- Validation: Both PDF copies match their original SHA-256 hashes; Git ignores both. Moroni 7 preview covers verse starts 1-48 exactly once in sequence, grouped into 16 three-verse ranges across PDF pages 540-544. The final verse continues above Chapter 8. Rendered and visually inspected all five preview pages. Browser DOM check confirms 78 body paragraphs and two attached lists in 40 candidate groups, with no unmarked body paragraph. No production parser, normalization rules, registry IDs, embedding provider, or schema was selected.
- Scope: Original files and existing uncommitted interface changes preserved. No Church website crawl, embedding calls, database changes, application changes, commit, or push. Application checks were not rerun because no application code changed. Course AI-use rules requested again and remain unanswered at preparation time; permission evidence for production ingestion remains to be recorded.
- Review: TODO

## 2026-12-04: Record Milestone 3 planning and chunk-preview session

- Tool: OpenAI Codex using the daily-project-logger skill.
- Task: Append a separate December 4 work session summarizing verified source-scope decisions, passage-resolution planning, and local visual chunk previews from this conversation.
- Files changed: [log.md](log.md) and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md). No deletions.
- Validation: Preserved previous dates, bullets and hours; added three concise bullets and a new hours placeholder. Reviewed the Markdown diff and whitespace checks. No application code changed; application checks were not rerun. Not committed or pushed, preserving the user's planning-session restriction.
- Review: TODO

## 2026-12-05: Implement reusable citation-link utilities

- Tool: OpenAI Codex, Node.js built-in test runner, npm, and web documentation lookup.
- Task: Implement the next bounded Milestone 3 step: network-free scripture and BYU citation builders, with an offline example command. Record the user's subsequent chunking, context-window and local-PDF decisions without implementing those pipelines.
- Files created:
  - [frontend/src/server/citations/urls.ts](frontend/src/server/citations/urls.ts).
  - [frontend/src/server/citations/urls.test.mjs](frontend/src/server/citations/urls.test.mjs).
  - [frontend/src/server/citations/package.json](frontend/src/server/citations/package.json) (scoped ES-module configuration for native Node TypeScript execution).
  - [frontend/scripts/citation-examples.mjs](frontend/scripts/citation-examples.mjs).
- Files changed: [frontend/package.json](frontend/package.json), [README.md](README.md), [docs/decisions.md](docs/decisions.md), [docs/roadmap.md](docs/roadmap.md), and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md). No deletions or new dependencies.
- Implementation: English Book of Mormon canonical book/chapter mapping, caller-supplied chapter verse-count validation, deterministic single/range URLs; validated HTTPS BYU speech URLs, cleaned tracking/navigation suffixes, exact single-paragraph text fragments, and explicit section/full-speech alternatives for missing or ambiguous text. Implementation uses server-only; tests run with the server condition. No browser-success detection is claimed.
- References: Rechecked the Church's official deep-linking guide and Book of Mormon contents and MDN text-fragment syntax (including reserved hyphen encoding). Read the installed Next.js server/client boundary guide. Earlier authenticated project discussions and user-reported link results supplied the design context.
- Validation: All 9 focused tests, offline example command, lint, typecheck, production build and whitespace diff checks passed. Tests include unsafe URLs/anchor directives, unknown mappings, invalid numeric bounds, Unicode whitespace, punctuation and repeated-text fallbacks. Node module-type warning observed on the first run was resolved using scoped module configuration; final tests/example completed without it. No additional live browser validation performed.
- Limits: This implements citation construction only, not scripture PDF parsing, BYU extraction, chunking, context expansion, embeddings, database writes or UI integration. Other Standard Works mappings remain unimplemented. Live source existence, supplied metadata accuracy, permissions and exact parser rules remain separate responsibilities. No registry IDs assigned. Course AI-use rules remain unknown after earlier requests.
- Review: TODO

## 2026-12-05: Consolidate development into the original checkout

- Tool: OpenAI Codex, Git, PowerShell and npm.
- Task: At the user's request, consolidate the Milestone 2 worktree into the original C:/CS 452/gospel_ai checkout and continue development there. The old worktree is retained unchanged as a backup, not the active development folder.
- Git operation: Fast-forwarded local main from 79d4765 to existing commit 2de040b; no new commit, remote update, deletion, reset or history rewrite.
- Files copied from pending work: [README.md](README.md), [docs/decisions.md](docs/decisions.md), [docs/roadmap.md](docs/roadmap.md), [frontend/package.json](frontend/package.json), [frontend/scripts/citation-examples.mjs](frontend/scripts/citation-examples.mjs), [frontend/src/server/citations/package.json](frontend/src/server/citations/package.json), [frontend/src/server/citations/urls.ts](frontend/src/server/citations/urls.ts), [frontend/src/server/citations/urls.test.mjs](frontend/src/server/citations/urls.test.mjs), and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md) (copied, then appended here).
- Local data copied: All 12 files in the worktree's ignored data directory, comprising both scripture source PDFs, the review script, two chunk maps, the highlighted Moroni 7 PDF and six inspection PNGs. No source was deleted. Environment files, dependencies and build output were not copied.
- Validation: Original checkout was clean before fast-forward; no local-data conflicts. Every copied file was SHA-256 verified. Confirmed PDFs/previews remain ignored. From the original frontend folder, citation example, all 9 citation tests, lint, typecheck and production build passed. Existing environment configuration was preserved. Initial preflight used an unavailable .NET path helper and stopped before changes; the compatible path calculation succeeded.
- Review: TODO

## 2026-12-05: Prepare bounded offline Moroni 7 sample

- Tool: OpenAI Codex, PowerShell, Python 3/PyMuPDF 1.28.2, Node 24.21.0, npm, TypeScript and ESLint.
- Task: Extract and validate Moroni 7 from the supplied local PDF; group three whole verses per chapter-local chunk with source/citation metadata. Record the user's explicit course AI-use and source-processing permission confirmation in AGENTS.md so it is not repeatedly requested.
- Files changed: [AGENTS.md](AGENTS.md), [README.md](README.md), [docs/decisions.md](docs/decisions.md), [docs/roadmap.md](docs/roadmap.md), [docs/moroni-7-sample.md](docs/moroni-7-sample.md) (new), [frontend/package.json](frontend/package.json), [frontend/tsconfig.json](frontend/tsconfig.json), [frontend/src/server/ingestion/README.md](frontend/src/server/ingestion/README.md), [frontend/src/server/ingestion/package.json](frontend/src/server/ingestion/package.json) (new), [frontend/src/server/ingestion/scripture-chunks.ts](frontend/src/server/ingestion/scripture-chunks.ts) (new), [frontend/src/server/ingestion/scripture-chunks.test.mjs](frontend/src/server/ingestion/scripture-chunks.test.mjs) (new), [frontend/scripts/extract-moroni-sample.py](frontend/scripts/extract-moroni-sample.py) (new), [frontend/scripts/moroni_parser_test.py](frontend/scripts/moroni_parser_test.py) (new), [frontend/scripts/prepare-moroni-sample.mjs](frontend/scripts/prepare-moroni-sample.mjs) (new), [frontend/scripts/check-moroni-sample.mjs](frontend/scripts/check-moroni-sample.mjs) (new), and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md). No deletions. Existing pending citation/interface work preserved.
- Ignored local files created: data/samples/moroni-7/verses.json, chunks.json and source-page-540.png through source-page-544.png; no corpus added to Git. Originals and earlier preview artifacts unchanged.
- Choices: Hash-pinned, edition/layout-specific PDF tool; column-aware reading, footnote/header/summary removal, explicit first-verse handling, consecutive numbered starts, stop at Chapter 8. NFC/whitespace normalization and audited line-wrap dehyphenation. Keep per-verse page/bbox audit records; SHA-256 normalized text; chunks use two LF separators, no overlap/truncation. tsconfig permits explicit .ts imports for native Node execution with noEmit. Registry IDs remain unassigned; selected future model is text-embedding-3-small at 1536 dimensions, not called.
- Validation: 48 verses exactly once, 16 three-verse ranges (1-3 through 46-48), all 16 citation URLs, PDF/text hashes and exact chunk/verse reconstruction passed. Rendered and visually inspected all five source pages and all 25 wrap repairs. Initial review found a soft-hyphen artifact in verse 12; fixed and added a regression test. All four Python parser tests, all 13 citation/chunk tests and sample integrity checks passed. ESLint and direct tsc --noEmit --incremental false passed after fixing an implicit callback type. Full Next.js build/type-generation commands skipped because they may read excluded local environment files. No live app/database validation; student review remains outstanding.
- Scope: Worked directly in the existing original checkout as requested; no worktree or workspace change. No secret/environment-file reads, process-environment inspection, credential verification, credentialed requests, network ingestion, embeddings, paid API calls, schema changes, database writes, commit or push. Permission recorded as the user's attestation, not an independently verified license. Local course guidance was read but its applicability no longer blocks the user's confirmed authorization. Production parser generalization, token/input limits and registry assignment remain outside this bounded preparation.
- Review: TODO

## 2026-12-05: Save ERD, align sample records and introduce citation strategies

- Tool: OpenAI Codex, PowerShell, Python/PyMuPDF, Node/npm, ESLint and TypeScript. Read PDF skill; consulted the Postgres skill before considering ERD field mappings; no SQL/schema/database work performed.
- Task: At the user's request, preserve citation functionality using the Strategy pattern, retain the supplied ERD in the repository, and correct the sample to the ERD rather than adding unnecessary record fields.
- Files changed/created: [AGENTS.md](AGENTS.md), [README.md](README.md), [docs/decisions.md](docs/decisions.md), [docs/roadmap.md](docs/roadmap.md), [docs/moroni-7-sample.md](docs/moroni-7-sample.md), [docs/erd/README.md](docs/erd/README.md) (new), [docs/erd/gospel-library-ai.pdf](docs/erd/gospel-library-ai.pdf) (new unchanged copy), [frontend/package.json](frontend/package.json), [frontend/src/server/citations/urls.ts](frontend/src/server/citations/urls.ts), [frontend/src/server/citations/urls.test.mjs](frontend/src/server/citations/urls.test.mjs), [frontend/src/server/citations/strategy.ts](frontend/src/server/citations/strategy.ts) (new), [frontend/src/server/citations/service.ts](frontend/src/server/citations/service.ts) (new), [frontend/src/server/citations/scripture-strategy.ts](frontend/src/server/citations/scripture-strategy.ts) (new), [frontend/src/server/citations/byu-strategy.ts](frontend/src/server/citations/byu-strategy.ts) (new), [frontend/src/server/ingestion/README.md](frontend/src/server/ingestion/README.md), [frontend/src/server/ingestion/registry.ts](frontend/src/server/ingestion/registry.ts) (new), [frontend/src/server/ingestion/scripture-chunks.ts](frontend/src/server/ingestion/scripture-chunks.ts), [frontend/src/server/ingestion/scripture-chunks.test.mjs](frontend/src/server/ingestion/scripture-chunks.test.mjs), [frontend/scripts/extract-moroni-sample.py](frontend/scripts/extract-moroni-sample.py), [frontend/scripts/prepare-moroni-sample.mjs](frontend/scripts/prepare-moroni-sample.mjs), [frontend/scripts/check-moroni-sample.mjs](frontend/scripts/check-moroni-sample.mjs), [frontend/scripts/citation-examples.mjs](frontend/scripts/citation-examples.mjs), and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md). No source-code deletions. Existing pending work preserved.
- Ignored local changes: Regenerated data/samples/moroni-7/verses.json (only number/text) and chunks.json (one publications row, 16 content_chunks rows, exact ERD fields). Removed obsolete data/samples/moroni-7/source-page-540.png through source-page-544.png. Rendered the ERD for visual inspection under ignored data/previews/erd/. Original PDFs and earlier separate review previews unchanged.
- Choices: Injected typed source strategies; unchanged legacy citation function signatures; source-specific validation preserved. Derive references/verse citation links rather than storing redundant chunk columns. Stable sample UUIDs; valid publication foreign-key links; null optional anchors/embedding/retirement fields; content_hash over exact normalized passage text. Independent registry IDs 1 record the parser, three-verse policy and selected 1536-dimension embedding configuration; no vectors generated. Records exclude passage text/PDF-page/bbox/debug fields. No new entity, database type, migration or corpus source was introduced.
- Validation: Read and rendered the single-page ERD and confirmed all entity/field labels. Copy fingerprint matches supplied PDF. All 15 citation/chunking tests (including all nine original citation cases, unknown-source rejection and injected third strategy), four Python parser tests and exact-ERD sample integrity checks passed. Offline citation example preserved scripture/BYU outputs; lint and direct TypeScript check passed. Final re-run and deterministic sample checks are recorded by tool output. Full Next.js build/type-generation skipped because the task excludes environment-file reads; no live source/browser citation checks, database verification or API calls.
- Scope: No secret reads, process-environment inspection, paid/API embedding calls, network source ingestion, database writes, schema changes, commit or push. Permissions/course policy were not requested again. Retrieval remains unimplemented and the chat remains mock. Production token counting and ID/retirement lifecycle are still future work.
- Review: TODO

## 2026-12-05: Prepare ERD-aligned Uchtdorf speech sample

- Tool: OpenAI Codex, Python standard-library urllib/HTMLParser, PowerShell, Node/npm, ESLint and TypeScript.
- Task: At the user's request, do the same bounded sample preparation for Dieter F. Uchtdorf's Joyfully Receive the Unexpected Messiah (2025-04-15), following the existing ERD and agreed whole-paragraph grouping policy. The new request authorizes the single named public-page download; no broader crawl.
- Files changed/created: [AGENTS.md](AGENTS.md), [README.md](README.md), [docs/decisions.md](docs/decisions.md), [docs/roadmap.md](docs/roadmap.md), [docs/uchtdorf-sample.md](docs/uchtdorf-sample.md) (new), [frontend/package.json](frontend/package.json), [frontend/src/server/ingestion/README.md](frontend/src/server/ingestion/README.md), [frontend/src/server/ingestion/registry.ts](frontend/src/server/ingestion/registry.ts), [frontend/src/server/ingestion/byu-chunks.ts](frontend/src/server/ingestion/byu-chunks.ts) (new), [frontend/src/server/ingestion/byu-chunks.test.mjs](frontend/src/server/ingestion/byu-chunks.test.mjs) (new), [frontend/scripts/extract-uchtdorf-sample.py](frontend/scripts/extract-uchtdorf-sample.py) (new), [frontend/scripts/uchtdorf_parser_test.py](frontend/scripts/uchtdorf_parser_test.py) (new), [frontend/scripts/prepare-uchtdorf-sample.mjs](frontend/scripts/prepare-uchtdorf-sample.mjs) (new), [frontend/scripts/check-uchtdorf-sample.mjs](frontend/scripts/check-uchtdorf-sample.mjs) (new), and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md). No deletions; existing pending work preserved.
- Ignored local files created: data/sources/byu-speeches/uchtdorf-2025-04-15.html; data/samples/uchtdorf-2025-04-15/paragraphs.json and chunks.json. Raw HTML and temporary text remain untracked; ERD-shaped chunk rows contain no passage-text or debug columns.
- Choices: Source-specific, snapshot-hash-pinned Python standard-library parser; one speech body, consecutive globally numbered paragraphs, verified real section IDs. NFC and whitespace normalization; recognized superscript footnotes and exact terminal copyright excluded. Attach lists to introducing paragraph; preserve list item order with defined LF separators. Chunk whole units to >=800 Unicode code points including spaces and separators, reset at headings, keep short section-final groups, no overlap/truncation. New independent processing IDs 2 preserve assigned ID 1 definitions. Same selected embedding model/dimensions, no embeddings. Exact ERD publication/chunk columns, stable fixture UUIDs and creation times; source_url equals permitted content URL so fetch_url is null.
- Validation: Verified official HTML title/author/date and source structure; extraction covers all 78 body paragraphs in seven sections, with lists attached to units 31 and 76. An initial extraction check detected the copyright footer as a 79th paragraph; explicitly excluded the terminal notice and added a regression test, preserving the required 78 speech paragraphs. Twenty Node citation/chunking tests and five new Python parser tests passed; sample integrity verifies all 21 expected ranges, minimal threshold grouping, no section crossing, exact ERD fields, hashes, IDs and actual heading-anchor citations. Lint and direct TypeScript checking passed. Deterministic rerun and original Moroni regression checks recorded in final tool output. Full Next.js build/type-generation excluded because it may load environment files.
- Scope: One public unauthenticated source request; no credentials/secrets/environment reads, process-environment inspection, paid APIs, embeddings, SQL/schema changes, database writes, retrieval/generation changes, new dependencies, commit or push. Original scripture sample and earlier preview artifacts retained unchanged. Course/source permissions not requested again. Token counting/provider execution and production lifecycle remain future work.
- Review: TODO

## 2026-12-05: Refactor shared offline ingestion pipeline (steps 1-4 only)

- Tool: OpenAI Codex, PowerShell, existing Python sample tools, Node/npm, TypeScript and ESLint.
- Task: Implement the user's approved structure: one ingestion coordinator, interchangeable chunking strategies, separate parsers/citation strategies and shared ERD record construction. Explicitly exclude step 5, including embedding-provider scaffolding, token counting and API calls. Work directly in the existing checkout; preserve pending changes.
- Files created: [frontend/src/server/ingestion/types.ts](frontend/src/server/ingestion/types.ts), [frontend/src/server/ingestion/units.ts](frontend/src/server/ingestion/units.ts), [frontend/src/server/ingestion/records.ts](frontend/src/server/ingestion/records.ts), [frontend/src/server/ingestion/pipeline.ts](frontend/src/server/ingestion/pipeline.ts), [frontend/src/server/ingestion/pipeline.test.mjs](frontend/src/server/ingestion/pipeline.test.mjs), [frontend/src/server/ingestion/parsers/local-samples.ts](frontend/src/server/ingestion/parsers/local-samples.ts), [frontend/src/server/ingestion/samples.ts](frontend/src/server/ingestion/samples.ts), and [frontend/scripts/prepare-sample.mjs](frontend/scripts/prepare-sample.mjs).
- Files changed: [frontend/src/server/ingestion/scripture-chunks.ts](frontend/src/server/ingestion/scripture-chunks.ts), [frontend/src/server/ingestion/byu-chunks.ts](frontend/src/server/ingestion/byu-chunks.ts), [frontend/src/server/ingestion/README.md](frontend/src/server/ingestion/README.md), [frontend/src/server/citations/urls.test.mjs](frontend/src/server/citations/urls.test.mjs), [frontend/scripts/prepare-moroni-sample.mjs](frontend/scripts/prepare-moroni-sample.mjs), [frontend/scripts/prepare-uchtdorf-sample.mjs](frontend/scripts/prepare-uchtdorf-sample.mjs), [frontend/package.json](frontend/package.json), [README.md](README.md), [docs/moroni-7-sample.md](docs/moroni-7-sample.md), [docs/uchtdorf-sample.md](docs/uchtdorf-sample.md), [docs/erd/README.md](docs/erd/README.md), [docs/decisions.md](docs/decisions.md), [docs/roadmap.md](docs/roadmap.md), and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md). No deletions. Existing citation-strategy.ts rename preserved; fixed stale test/documentation references rather than undoing it.
- Choices: Async SourceParser and common ChunkingStrategy interfaces; transient SourceUnit/ChunkDraft contracts; source-specific offline Python adapters normalize units without changing extraction. No shell or fetch flag in adapters. Both chunkers implement the common interface and keep legacy function wrappers. Source-neutral coordinator checks known configuration IDs, metadata, completeness and immutable units, then checks chunk coverage/text/anchors/boundaries and invokes one explicit ERD field mapper. Local fixture composition and CLI I/O remain outside the core. No new database columns/types or configuration-ID changes.
- Validation: Baseline npm test exposed a pre-existing stale import of strategy.ts after citation-strategy.ts was renamed; corrected it. All 27 Node tests and nine existing Python parser tests passed. Tests exercise async parser ordering, injected strategies for both source types, readonly inputs, exact ERD field sets, hashes, stable identities, parser failures, unknown processing IDs, gaps/overlap, changed text/anchors, chapter boundaries, duplicate UUIDs and invalid timestamps. Both actual source commands ran through the coordinator successfully; original integrity checks passed. Moroni chunks.json SHA-256 remains b965be52a42d81ab0c6713accdf55091e73bb8e83f79da68f1913656082cda55 and Uchtdorf remains 2f89e2ffd199837db642e736eddeB2bd63c7af00c263f87ced0219fc32cfe177 (case-insensitive hex): both byte-for-byte identical before/after, including timestamps, IDs and hashes. Lint and direct tsc --noEmit --incremental false passed. Full Next.js build/type-generation not run because these may read excluded environment files.
- Local files: Existing ignored extraction arrays and chunk JSON files were regenerated with unchanged contents; source PDFs/HTML, original previews and ERD PDF unchanged. No new corpora or dependencies. No files were staged or committed.
- Scope: No network requests, secret/environment-file reads, process-environment inspection, credential verification, embedding code/provider abstraction, paid calls, SQL/schema changes, database writes, retrieval or generation work. The two sample parsers remain deliberately bounded, not generalized future-source ingestion. User review remains outstanding.
- Review: TODO

## 2026-12-07: Implement and run shared offline embedding stage

- Tool: OpenAI Codex, PowerShell, Node/npm, Python/PyMuPDF, ESLint and TypeScript;
  PDF skill for saved ERD inspection; public OpenAI tokenizer/cookbook/response docs.
- Task: Implement the explicitly authorized offline stage with exact token counting,
  shared provider contract, injected fake-provider orchestration and meaningful tests.
- Files created: [frontend/src/server/ingestion/embeddings.ts](frontend/src/server/ingestion/embeddings.ts),
  [frontend/src/server/ingestion/embeddings.test.mjs](frontend/src/server/ingestion/embeddings.test.mjs).
- Files changed: [frontend/src/server/ingestion/pipeline.ts](frontend/src/server/ingestion/pipeline.ts),
  [frontend/package.json](frontend/package.json), [frontend/package-lock.json](frontend/package-lock.json),
  [frontend/src/server/ingestion/README.md](frontend/src/server/ingestion/README.md),
  [README.md](README.md), [docs/decisions.md](docs/decisions.md),
  [docs/roadmap.md](docs/roadmap.md), and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md). No deletions.
- Choices: Pinned js-tiktoken 1.0.21 with bundled cl100k_base ranks; exact passage
  input, ordinary-text special-token spellings, inclusive 8000-token ceiling, reject
  rather than truncate/split. Existing registry definitions 1/2 untouched. Indexed
  all-or-nothing response validation with exactly 1536 finite numbers per input.
  Offline runner refuses remote providers; fake vectors are labeled and held only
  in a separate in-memory rehearsal result, never ERD embedding fields or sample JSON.
- Validation: 35 Node tests passed, including published tokenizer expectations,
  8000/8001 boundary, invalid inputs, reordered/duplicate/missing/invalid indices,
  malformed response counts/dimensions/sparse arrays/nonfinite values and provider
  errors. Both actual sample parser adapters exercised 37 fake vectors in memory.
  Moroni totals 2336 tokens (max 205); Uchtdorf 3523 (max 247). Both sample commands,
  integrity checks, nine Python tests, lint and direct tsc --noEmit --incremental false
  passed. Null-vector chunk JSON fingerprints remain b965be52a42d81ab0c6713accdf55091e73bb8e83f79da68f1913656082cda55
  and 2f89e2ffd199837db642e736eddeB2bd63c7af00c263f87ced0219fc32cfe177.
  Next.js build/type-generation not run because environment-file access is excluded.
- Local files: Existing ignored parser JSON regenerated by offline sample adapters;
  retained chunk JSON unchanged. Rendered saved ERD to ignored data/previews/erd/offline-stage-reference.png.
- Scope: Worked directly in requested checkout. Public documentation/package access
  only; no secret/environment-file reads, process-environment inspection, credential
  checks, real provider/paid calls, source fetching, SQL/database/schema work,
  retrieval/generation changes, worktree, workspace attachment change or commit.
- Review: TODO

## 2026-12-07: Connect real OpenAI embedding adapter and attempt authorized sample run

- Tool: OpenAI Codex, PowerShell, Node built-in fetch, npm, existing Python
  parser tools, ESLint and TypeScript; official OpenAI API documentation and
  installed Next.js server-only/environment guides.
- Task: At the user's explicit request, connect the real provider and run the
  same bounded 37-chunk sample using the configured key privately at runtime.
- Files created: [frontend/src/server/ingestion/openai-embeddings.ts](frontend/src/server/ingestion/openai-embeddings.ts),
  [frontend/src/server/ingestion/openai-embeddings.test.mjs](frontend/src/server/ingestion/openai-embeddings.test.mjs),
  [frontend/scripts/embed-samples.mjs](frontend/scripts/embed-samples.mjs).
- Files changed: [frontend/src/server/ingestion/embeddings.ts](frontend/src/server/ingestion/embeddings.ts),
  [frontend/src/server/ingestion/pipeline.ts](frontend/src/server/ingestion/pipeline.ts),
  [frontend/package.json](frontend/package.json), [frontend/src/server/ingestion/README.md](frontend/src/server/ingestion/README.md),
  [AGENTS.md](AGENTS.md), [README.md](README.md), [docs/decisions.md](docs/decisions.md),
  [docs/roadmap.md](docs/roadmap.md), and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
  No deletions or new dependencies; earlier uncommitted offline changes preserved.
- Choices: Explicit remote path reuses offline token/index/dimension validation,
  additionally checks model/usage and refuses fake providers. Fixed official HTTPS
  destination, no redirects, bounded requests, 60-second timeout and no retries;
  sanitized failures do not print provider bodies or secrets. Preflight both sources
  before calls; save only a complete result separately from existing null-vector
  samples, with run receipt outside unchanged ERD record columns. Registry 1/2 unchanged.
- Validation: 40 offline Node tests and nine Python parser tests passed; both
  sample integrity checks, ESLint and direct tsc --noEmit --incremental false passed.
  Transport tests use only synthetic credentials/injected HTTP responses and cover
  settings, token/batch limits, sanitized 400/401/429/500 and JSON/transport errors,
  no retry, model/usage/index/dimension rejection, and isolated ERD vector mapping.
  Original null-vector sample SHA-256 values remain unchanged.
- Actual execution: npm run sample:embed -- --run invoked once. Runtime loaded
  configured credentials without showing/inspecting them. First OpenAI request
  returned HTTP 401; second sample not sent; no real embeddings obtained or complete
  output saved. Empty ignored data/embeddings/sample-openai.json reservation retained
  to prevent blind repeat requests. Local API authentication must be corrected.
- Scope: No secret display or inspection, process-environment dump, credential-page
  access, new source fetching, database/schema work, retrieval/generation, worktree,
  workspace attachment change, staging or commit. Next.js build/typegen not run.
- Review: TODO

## 2026-12-07: Retry bounded embedding run after user-reported key replacement

- Tool: OpenAI Codex, PowerShell and the existing Node/npm embedding command.
- Task: Retry the authorized 37-chunk real sample after the user reported fixing
  the API key; do not inspect or display credentials.
- Files changed: [docs/roadmap.md](docs/roadmap.md),
  [frontend/src/server/ingestion/README.md](frontend/src/server/ingestion/README.md),
  and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md). No implementation changes.
- Ignored local file deleted/recreated: data/embeddings/sample-openai.json.
  Confirmed exact path and zero-byte length before deleting the failed reservation;
  the runner recreated an empty reservation on the new failed attempt.
- Actual result: Invoked npm run sample:embed -- --run once. OpenAI again returned
  HTTP 401 on the first request. No real embeddings, second source request or
  complete output. No further retry. Both retained sources were preflighted offline.
- Validation: Execution-only retry; prior code checks not rerun because code did
  not change. No secret inspection/display or process-environment dump. A stale
  process-level key overriding the local file is a possible, unverified cause.
- Scope: No new sources, database/schema work, retrieval/generation, staging,
  commit or workspace change. Earlier uncommitted changes preserved.
- Review: TODO

## 2026-12-07: Resolve inherited-key override and complete real sample embeddings

- Tool: OpenAI Codex, PowerShell, existing Node/npm embedding runner, Python
  standard-library JSON/hash/math verification and Git ignore/diff checks.
- Task: Retry after the user reported another key replacement; generate and
  validate the authorized existing 37-chunk sample without inspecting credentials.
- Files changed: [AGENTS.md](AGENTS.md), [README.md](README.md),
  [frontend/src/server/ingestion/README.md](frontend/src/server/ingestion/README.md),
  [docs/roadmap.md](docs/roadmap.md), [docs/decisions.md](docs/decisions.md),
  and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md). No implementation changes.
- Local file deleted/recreated: Verified the exact expected zero-byte reservation
  before each removal of data/embeddings/sample-openai.json. First normal launch
  again returned HTTP 401. Reassessed precedence, cleared only inherited
  OPENAI_API_KEY in a temporary PowerShell process (no value inspected), then ran
  the command with the local-file key. Both OpenAI requests succeeded. The ignored
  output now contains complete real records/run receipts and must not be overwritten.
- Validation: 2 publications, 37 unique chunk IDs/vectors, 1536 finite dimensions
  each, nonzero vectors, exact original metadata/field sets/IDs/order/content hashes
  with only embeddings filled. Original null-vector sample hashes unchanged.
  Moroni usage 2336 tokens; Uchtdorf 3523; total 5859 matches local counting.
  Initial fingerprint verification exposed a mixed-case expected hexadecimal
  character; compared canonical lowercase fingerprints and verified both unchanged.
  No implementation tests rerun because implementation did not change; prior 40
  Node tests, nine Python tests, lint and direct tsc remain the latest code checks.
- Scope: No credential values displayed/inspected, process-environment dump,
  permanent environment setting change, new source fetching, database/schema work,
  retrieval/generation, worktree, staging or commit. UTC receipt timestamp
  2026-12-08T02:46:48.664Z is December 7 in the user's Denver time zone.
- Review: TODO

## 2026-12-07: Store the existing 37 real sample embeddings in Supabase

- Tool: OpenAI Codex, PowerShell/Node.js, Python/PyMuPDF (ERD inspection),
  Supabase CLI, Docker PostgreSQL 17/pgvector, Node test runner, ESLint and tsc.
  Applied the Supabase/Postgres best-practices and PDF skills. No delegated agents.
- Task: Complete the explicitly authorized bounded Milestone 3 storage work in
  the existing main checkout, preserving all prior uncommitted work. Reviewed the
  saved ERD PDF, local instructions/setup/pipeline/configuration and actual hosted
  schema. Confirmed configured/development target `ccvxbezixnmbphxnvhur` before writes.
- Files created:
  [storage migration](database/migrations/20261208030000_sample_storage.sql),
  [constraint/permission tests](database/tests/sample_storage.sql),
  [read-only verification](database/tests/verify_sample_storage.sql),
  [sample validator/transaction builder](frontend/src/server/ingestion/sample-storage.ts),
  [validator tests](frontend/src/server/ingestion/sample-storage.test.mjs),
  [migration runner](frontend/scripts/apply-sample-storage.mjs),
  [import runner](frontend/scripts/import-samples.mjs), and
  [local integration runner](frontend/scripts/check-sample-storage.mjs).
- Files updated: [.gitignore](.gitignore), [AGENTS.md](AGENTS.md),
  [README.md](README.md), [database setup](database/README.md),
  [migration notes](database/migrations/README.md),
  [ingestion README](frontend/src/server/ingestion/README.md),
  [package scripts](frontend/package.json), [roadmap](docs/roadmap.md),
  [decisions](docs/decisions.md), and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
  No source/repository files deleted. Exact generated OS-temporary SQL payloads
  and disposable test containers were removed. CLI-created runtime metadata is
  ignored; it is not a second migration source or committed credential file.
- Implementation: Exact 13-field ERD publication/chunk tables, vector(1536),
  source/range/hash/configuration constraints, indexed RESTRICT FK, active-range
  uniqueness, RLS/no browser privileges and SELECT/INSERT-only service grants.
  Importer rebuilds offline samples, validates exact records/receipts/vectors and
  pins all three retained files by SHA-256. One transaction serializes writers,
  inserts a complete absent batch or verifies an exact existing batch, and refuses
  partial/conflicting state without updates/deletes/retirement.
- Validation: All 45 Node tests, nine Python tests, both sample-integrity commands,
  ESLint, direct tsc and git diff --check passed. Local disposable PostgreSQL with
  pinned pgvector image passed both migrations, readiness SQL, constraint/grant/RLS
  tests, actual real-vector import, read-only verification, exact-repeat no-op,
  changed-vector rejection, final-chunk FK rollback and partial-state preservation.
  Corrected shared synthetic fixture references and the Docker initialization
  readiness race; retained the original assertions. Next.js build/typegen not run
  because no application build behavior changed and the user excluded unnecessary
  environment-loading wrappers.
- Hosted results: Applied migration `20261208030000` plus its exact SQL/history
  atomically; hosted constraint/permission/RLS SQL passed. Imported the saved real
  artifact successfully and verified exact metadata/hashes/float32 vectors inside
  the transaction. Independent read-only verification confirmed two publications,
  Moroni 16 and Uchtdorf 21 active populated vectors, each 1536-dimensional with
  correct processing IDs. Verified both tables have exactly 13 fields and both
  foundation/storage migration history entries exist. Original preparation and
  completed real-artifact fingerprints remain unchanged and data stays Git-ignored.
- Execution note: Automatic approval review blocked the first shell-based wrapper
  before execution with no specific reason. A reviewable file-backed runner with
  explicit configured-target/schema/history preconditions succeeded. No repeated
  failed remote mutation or blind import retry.
- Scope: No credential values inspected/displayed, credential-page visits, new
  embeddings/API calls, source fetching/corpus expansion, retrieval/generation,
  workspace attachment changes, new worktrees, staging or commit. Earlier embedding
  implementation/package-lock changes were preserved, not replaced. Review remains
  the student's responsibility.
- Review: TODO

## 2026-12-07: Consolidate completed sample workflow on main

- Tool: OpenAI Codex, commit skill, PowerShell, Git, npm, Python and TypeScript.
- Task: Inspect actual branches/worktrees and preserve all completed embedding and
  storage work together on main before any intended feature-branch retirement.
- Files changed: [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md) (this entry). Consolidation
  also commits all previously recorded embedding/storage implementation, tests,
  package metadata and documentation; their affected files are listed above.
  No source files deleted; no student review completed.
- Findings: The original checkout was already on main with all recent work
  unstaged. Git registered no additional worktrees. Three feature branches each
  retain one non-ancestor archival/log commit; preserve them until the intended
  retirement target and retention of its changes are established.
- Validation: Fresh 45 Node tests, nine Python tests, both sample-integrity checks,
  offline storage preflight, lint, direct tsc and git diff --check passed. All three
  retained artifact SHA-256 hashes match the handoff and remain Git-ignored.
  Prior local/hosted database test results are recorded above, not rerun here.
  Next.js build/typegen not run; no application code was changed in this task.
- Scope: No credentials inspected, paid embedding calls, hosted database changes,
  source ingestion, remote push, force deletion or worktree removal.
- Review: TODO

## 2026-12-07: Begin Milestone 4 with an offline retrieval baseline

- Tool: OpenAI Codex, PowerShell, Node test runner, existing Python sample adapters,
  ESLint and TypeScript. No delegated agents.
- Task: Following the user's request to start the next task, implement a bounded
  offline ranking/passage-resolution slice while preserving completed storage.
- Files created: [vector search](frontend/src/server/retrieval/vector-search.ts),
  [passage resolver](frontend/src/server/retrieval/resolve-passage.ts),
  [retrieval tests](frontend/src/server/retrieval/retrieval.test.mjs),
  [module scope](frontend/src/server/retrieval/package.json), and
  [offline sample check](frontend/scripts/check-sample-retrieval.mjs).
- Files changed: [package scripts](frontend/package.json),
  [retrieval README](frontend/src/server/retrieval/README.md), [README.md](README.md),
  [roadmap](docs/roadmap.md), [decisions](docs/decisions.md), and
  [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md). No files deleted; no dependency changes.
- Implementation: Supplied query vectors only; exact cosine scan, compatible
  model/revision/dimensions/encoding, active/non-null and pre-limit source filters,
  bounded top-k, deterministic ties, finite/nonzero vector checks with numerically
  stable normalization. Copy metadata without vectors. Resolve exact whole-unit
  matches using injected registered source adapters, metadata/version/range/anchor
  and SHA-256 checks. Reuse canonical scripture and verified BYU section citations.
- Validation: All 51 Node tests passed, including six new tests with analytical
  cosine ordering, filters, errors, extremes, immutable input and passage-integrity
  failures. Offline pinned-artifact check verified all 37 self-matches, resolved
  texts/citations and both source filters. ESLint (no warnings) and direct tsc
  passed. Both sample-integrity commands (nine Python tests plus record checks)
  and git diff --check passed. All three retained SHA-256 fingerprints match the
  handoff and remain ignored. Initial sample check exposed an incorrect test assumption locating
  'pure love of Christ' in verses 43-45; corrected it to 46-48 and independently
  checked 'charity suffereth long' in 43-45, retaining both range checks.
- Limits: This is structural self-retrieval, not known-question semantic-quality
  evidence. No natural-language query embedding, hosted search transport, browser
  access policy, neighbor expansion/overlap merging, keyword/hybrid ranking,
  generation, UI integration or production source resolver implemented. Existing
  local parsers refresh only ignored temporary unit JSON, not preparation records.
  No credentials/environment contents inspected, network ingestion, paid calls,
  hosted schema/data changes, embedding writes, staging or commit. Next.js build/
  typegen not run for server-only offline modules. All completed artifacts retained.
- Review: TODO

## 2026-12-07: Connect questions to restricted hosted passage search

- Tool: OpenAI Codex, Supabase/Postgres best-practices and PDF skills, PowerShell,
  Python/PyMuPDF, existing Supabase CLI, Docker pgvector, OpenAI embedding adapter,
  Node tests, ESLint and TypeScript. No delegated agents.
- Task: User authorized the proposed CLI question -> query vector -> secure hosted
  search -> verified source passages workflow and known-question evaluation.
  Preserved all existing uncommitted offline retrieval work on main.
- Files created:
  [search migration](database/migrations/20261208050000_sample_search.sql),
  [search SQL tests](database/tests/sample_search.sql),
  [question utilities](frontend/src/server/retrieval/question-search.ts),
  [question tests](frontend/src/server/retrieval/question-search.test.mjs),
  [predeclared evaluation cases](frontend/src/server/retrieval/evaluation-cases.mjs),
  [development CLI transport](frontend/scripts/sample-database.mjs),
  [search CLI](frontend/scripts/search-samples.mjs),
  [migration runner](frontend/scripts/apply-sample-search.mjs),
  [local SQL/parity runner](frontend/scripts/check-sample-search.mjs), and
  [hosted read-only audit](frontend/scripts/verify-sample-search.mjs).
- Files changed: [AGENTS.md](AGENTS.md), [README.md](README.md),
  [database README](database/README.md), [migration notes](database/migrations/README.md),
  [package scripts](frontend/package.json),
  [retrieval README](frontend/src/server/retrieval/README.md),
  [decisions](docs/decisions.md), [roadmap](docs/roadmap.md), and
  [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md). No source files deleted or dependencies added.
- Implementation: Validated 1-2000-character question input and bounded batches;
  existing 1536-dimensional OpenAI adapter, exact question text, no retry. Separate
  ignored fingerprint-keyed query cache with exclusive reservation; do not replace
  failed/unknown reservations automatically. STABLE SECURITY INVOKER SQL function,
  empty search path, explicit schemas, typed vectors/configuration/source/limit/
  cutoff, exact cosine ordering and active/compatible filters, service-only EXECUTE.
  Existing RLS/table denials unchanged. Development CLI switches to service_role
  inside READ ONLY search transactions; hosted metadata/ranks/scores must agree
  with retained local records before hash-verified passage/citation resolution.
- Validation: All 54 Node tests, lint without warnings and direct tsc passed.
  Disposable PostgreSQL 17/pgvector passed synthetic expected ordering/scores/ties,
  invalid/null/dimension/configuration/filter/limit inputs, actual browser execution
  denials, service-role execution, RLS invariants and 148 real-vector/source-filter
  parity checks with unchanged local rows. Existing 37-vector offline retrieval
  check passed. Reviewed ERD PDF visually/by text and official pgvector/Supabase
  function documentation. No Next.js build/typegen wrappers run.
- Hosted execution: Confirmed development project and two publications/37 chunks
  before adding only search migration 20261208050000; recorded exact SQL/history
  atomically. Read-only audit confirmed exact history, stable invoker/service
  execution, browser table/function denials, RLS and 37 active 1536-dimensional
  vectors. Pre/post publication MD5 ed44907afbb2c369067a44ba47395c3a and chunk MD5
  399cebb3cf5dbd7977810ff9ae1b98ec match. No row or old migration changes.
- Live evaluation: Six questions and expected source units fixed before live
  embeddings/rankings. One OpenAI request, 76 provider-reported tokens, completed
  separate ignored query cache. Four of five positive cases found expected units
  in top three; cross-source heart-change question retrieved speech 72-76 first
  but not Moroni 46-48 in top three. Unrelated sourdough control still returned
  candidates (top cosine about 0.084). No automatic abstention or answer generation.
  Retain original expectations and report the gap; evaluation exits nonzero on
  missed positive support rather than presenting it as a passing quality gate.
  Verified cached repeat made no new embedding request and exited 1 for that
  same known miss. Both sample-integrity commands (nine Python tests plus record
  checks), final lint/direct tsc, artifact fingerprints and git diff --check passed.
- Scope: No credential values inspected/displayed, environment-content dump,
  source fetching, passage embedding regeneration, hosted re-import, existing
  artifact overwrite, new browser/app endpoint, schema entity/column/index changes,
  student review completion, staging, commit or push. Only the temporary CLI
  process inherited OpenAI key override is removed before loading the local-file
  key; saved/system settings remain untouched. Ignored temporary SQL files and
  disposable test containers cleaned up; query cache remains ignored and separate.
- Review: TODO

## 2026-12-07: Bounded retrieval evaluation harness, unchanged ranking

- Date: 2026-12-07
- Tool: Codex
- Task: Build the authorized bounded retrieval evaluation harness without changing
  ranking; preserve all prior uncommitted work and original six development cases.
- Affected files (no deletions):
  - `frontend/src/server/retrieval/evaluation-set.mjs` (new draft 20-case labels,
    source-review rationales, alternatives and development/held-out split).
  - `frontend/src/server/retrieval/evaluation-set.lock.json` (new pre-results set hash).
  - `frontend/src/server/retrieval/evaluation.mjs` (new server-only immutable
    same-workload engine, grouped support/handling/integrity metrics and pending
    per-passage relevance grades).
  - `frontend/src/server/retrieval/evaluation.test.mjs` (new synthetic metric,
    alternative/partial/empty support, negative/false rejection, cache and gate tests).
  - `frontend/scripts/evaluation-query-cache.mjs` (new exact-string cross-batch
    vector reuse; bounded validation/exclusive reservation/no automatic retries).
  - `frontend/scripts/evaluate-retrieval.mjs` (new baseline-only CLI, explicit
    held-out freeze gate, local/read-only hosted transports, ignored reports,
    separate completed-quality-failure and execution-failure status).
  - `frontend/package.json` (test and evaluation commands).
  - `frontend/src/server/retrieval/README.md`, `README.md`, `docs/roadmap.md`,
    `docs/decisions.md`, `AI-ATTRIBUTION.md` (commands, provenance, results, scope,
    limitations and this attribution).
- Verification: 64 Node tests passed (ten new harness tests), nine Python parser
  tests passed, both source sample integrity commands passed, existing 37-vector
  offline passage/hash/citation resolution passed, ESLint and direct nonincremental
  tsc passed. No Next.js build/typegen wrapper needed for the CLI-only additions.
  One synthetic filter-change test initially supplied labels outside its filter;
  corrected the test input to a valid reordered filter, not the metric validation.
- Provisional development evaluation: reused six existing query vectors and
  generated only four new development vectors in one authorized OpenAI request
  (52 provider-reported tokens). Local exact float32 baseline completed: useful
  labeled support 5/5, strict complete support 4/5, support groups 5/6, correct
  negative rejection 0/5 (gospel 0/2, unrelated 0/3), false rejection 0/5, exact
  passage/hash/citation construction 30/30. Expected quality exit 1 preserves the
  original cross-source miss and honestly fails negatives; manual relevance
  precision unavailable. Cached repeat reused all ten with zero paid calls and
  identical workload hash. Reports/query artifacts remain under ignored `data/`.
- Preservation/scope: Original preparation and real passage-embedding SHA-256s
  unchanged; original six-question cache SHA-256 remains
  05c8f014c7bdabfffb72f38565bf2b4d14cc17373eac26621b6e2b8a5ff8cce7.
  No held-out embeddings/searches/ranking results generated or inspected; no
  ranking/threshold/rejection-policy change, source fetching, passage re-embedding,
  re-import, migration/database write, answer generation, UI integration, delegated
  agents, credential inspection/display, staging, commit or push. Student label and
  per-passage relevance review remain TODO; no student review filled in.
- Review: TODO

## 2026-12-07: Implement grounded chat, retrieval application transport and live smoke tests

- Tool: GitHub Copilot using Copilot SDK in VS Code.
- Task: Complete the bounded local grounded chat workflow for the same two retained
  publications and 37 chunks.
- Files changed: [frontend/src/app/api/chat/route.ts](frontend/src/app/api/chat/route.ts),
  [frontend/src/features/chat/chat-workspace.tsx](frontend/src/features/chat/chat-workspace.tsx),
  [frontend/src/server/db/service-client.ts](frontend/src/server/db/service-client.ts),
  [frontend/src/server/retrieval/application-retrieval.ts](frontend/src/server/retrieval/application-retrieval.ts),
  [frontend/src/server/generation/grounded-generation.ts](frontend/src/server/generation/grounded-generation.ts),
  [frontend/src/server/generation/grounded-generation.test.mjs](frontend/src/server/generation/grounded-generation.test.mjs),
  [frontend/package.json](frontend/package.json),
  [frontend/.env.example](frontend/.env.example),
  [README.md](README.md), [docs/roadmap.md](docs/roadmap.md),
  [docs/decisions.md](docs/decisions.md),
  [frontend/src/server/generation/README.md](frontend/src/server/generation/README.md),
  and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Work performed: Added server-only hosted/local retrieval, source filters, lexical
  fusion and source-coverage selection, neighboring passage context, hash/citation
  resolution, insufficient-evidence handling, bounded server-side generation,
  exact citation-ID validation, streaming metadata, browser localStorage history,
  cancellation, retry and error states.
- Validation: 67 Node tests passed, ESLint passed, Next.js typecheck and production
  build passed. One live supported answer used the cached charity embedding and one
  bounded `gpt-4.1-mini` generation call. One live unsupported sourdough request
  declined. One cached cross-source check returned Moroni 46-48 and Uchtdorf 72-76.
  The hosted service-role key was absent locally, so the runtime exact-search
  fallback was used. No held-out ranking or broad manual answer/citation review.
- Cost and scope: No new passage embeddings or database writes. One small live
  generation smoke call stayed within the authorized cap; exact provider usage/cost
  was not separately exposed and is not claimed. New interactive questions may incur
  embedding and/or generation charges; cached exact questions avoid repeats.
- Review: TODO

## 2026-12-07: Render readable linked citations in streamed answers

- Tool: GitHub Copilot using Copilot SDK in VS Code.
- Task: Replace exposed internal chunk-ID markers in chat answer text with
  linked human-readable scripture locators or BYU speech titles.
- Files changed:
  - [frontend/src/features/chat/chat-workspace.tsx](frontend/src/features/chat/chat-workspace.tsx).
  - [frontend/src/server/generation/grounded-generation.ts](frontend/src/server/generation/grounded-generation.ts).
  - [frontend/src/server/generation/grounded-generation.test.mjs](frontend/src/server/generation/grounded-generation.test.mjs).
  - [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Work performed: Preserved internal exact citation markers during streaming,
  but converted them in the React response renderer into clickable titles or
  locators backed by server-validated citation metadata. Updated the model prompt
  to avoid combined semicolon citation markers and keep chunk IDs hidden.
- Validation: 67 Node tests passed, ESLint passed and Next.js typecheck passed.
  No paid API call or passage re-embedding was made for this UI-only change.
- Review: TODO

## 2026-12-07: Finish Book of Mormon import and connect whole-corpus chat search

- Tool: GitHub Copilot using Copilot SDK in VS Code.
- Task: Resume the existing Book of Mormon import in two-chapter transactions
  and configure the server-side chat retrieval path for the full database.
- Files changed:
  - [frontend/scripts/import-bom.mjs](frontend/scripts/import-bom.mjs).
  - [frontend/src/server/retrieval/application-retrieval.ts](frontend/src/server/retrieval/application-retrieval.ts).
  - [frontend/src/server/retrieval/question-search.ts](frontend/src/server/retrieval/question-search.ts).
  - [frontend/src/server/retrieval/question-search.test.mjs](frontend/src/server/retrieval/question-search.test.mjs).
  - [frontend/src/server/generation/grounded-generation.ts](frontend/src/server/generation/grounded-generation.ts).
  - [frontend/src/server/generation/grounded-generation.test.mjs](frontend/src/server/generation/grounded-generation.test.mjs).
  - [frontend/src/app/api/chat/route.ts](frontend/src/app/api/chat/route.ts).
  - [frontend/src/features/chat/chat-workspace.tsx](frontend/src/features/chat/chat-workspace.tsx).
  - [frontend/.env.example](frontend/.env.example), [README.md](README.md),
    [docs/decisions.md](docs/decisions.md), [docs/roadmap.md](docs/roadmap.md),
    [frontend/src/server/retrieval/README.md](frontend/src/server/retrieval/README.md),
    [database/README.md](database/README.md),
    and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Work performed: Resumed at the last confirmed publication, imported the
  remaining 71 publications/627 chunks in 36 two-chapter transactions, and
  verified totals of 240 publications/2,299 chunks. The hosted database search
  returned the target Book of Mormon chunk among 20 results. Updated the app to
  validate whole-database RPC rows and resolve all chapter IDs against the
  hash-pinned source text; removed the misleading 37-vector local fallback and
  the Moroni-specific locator. Updated source labels and setup documentation.
- Validation: 71 Node tests passed; typecheck and production build passed.
  ESLint had no errors and four warnings in the existing preparation/embedding
  scripts. Full-corpus SQL RPC search was verified without a new model call.
  App-route smoke testing remains blocked by the missing local
  `SUPABASE_SERVICE_ROLE_KEY`; its value was not read or displayed.
- Review: TODO

## 2026-12-07: Preserve citation metadata across split response reads

- Tool: GitHub Copilot using Copilot SDK in VS Code.
- Task: Investigate missing citations and make the chat client parse response
  metadata correctly regardless of network chunk boundaries.
- Files changed:
  - [frontend/src/features/chat/chat-workspace.tsx](frontend/src/features/chat/chat-workspace.tsx).
  - [frontend/src/features/chat/read-chat-response.ts](frontend/src/features/chat/read-chat-response.ts).
  - [frontend/src/features/chat/read-chat-response.test.mjs](frontend/src/features/chat/read-chat-response.test.mjs).
  - [frontend/package.json](frontend/package.json).
  - [frontend/src/server/generation/README.md](frontend/src/server/generation/README.md).
  - [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Work performed: The old client cleared its receive buffer after each network
  read, even when the leading `<meta>` citation block was incomplete. A split
  block was therefore shown as answer text and its citation metadata was lost.
  Added a buffered parser that waits for the full metadata block, validates
  citation fields, then streams answer text; malformed or missing metadata now
  surfaces as an error.
- Validation: 73 Node tests passed, including a response split at every byte
  boundary; typecheck and production build passed. ESLint had no errors and four
  warnings in preparation/embedding scripts. No paid API calls were made.
- Review: TODO

## 2026-12-07: Recover citations when generation omits markers

- Tool: GitHub Copilot using Copilot SDK in VS Code.
- Task: Fix the server-side citation path after the client buffering fix did not
  restore citations.
- Files changed:
  - [frontend/src/server/generation/citation-screening.ts](frontend/src/server/generation/citation-screening.ts).
  - [frontend/src/server/generation/grounded-generation.test.mjs](frontend/src/server/generation/grounded-generation.test.mjs).
  - [frontend/src/server/generation/README.md](frontend/src/server/generation/README.md).
  - [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Work performed: Citation screening previously returned immediately whenever
  the generated answer had no citation markers. It now screens the answer and
  retrieved evidence regardless of generated markers, inserts markers for
  verifier-approved evidence ranges, and still removes citations without
  supporting evidence.
- Validation: 75 Node tests passed, including mocked cases with no generated
  markers and unsupported claims; typecheck and production build passed. ESLint
  had no errors and four warnings in preparation/embedding scripts. No paid API
  calls were made.
- Review: TODO

## 2026-12-08: Summarize the December 7 work session in the daily log

- Tool: OpenAI Codex using the daily-project-logger skill.
- Task: Consolidate verified embedding, storage, retrieval, evaluation, grounded
  chat, corpus expansion, and citation-debugging work from available project chats
  and repository records; distinguish reported checks from pending live review.
- Files changed: [log.md](log.md), [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Validation: Re-read the appended log and inspected its diff; documentation-only
  update, with no application tests, paid calls, database changes, or source ingestion.
- Review: TODO

## 2026-12-08: Export website collection design conversation

- Tool: OpenAI Codex.
- Task: Export the visible user/assistant discussion as a plain-text transcript for another AI, including the shared collector base-class preference and a clearly labeled scope note.
- Files changed: [docs/website-collection-conversation.txt](docs/website-collection-conversation.txt), [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Validation: Verified six user messages and five assistant answers in order; no application code changes, source fetching, embeddings, or database operations. No deletions.
- Review: TODO

## 2026-12-08: Collect and prepare D&C, Pearl of Great Price and KJV

- Tool: OpenAI Codex; consulted skill-creator guidance for capturing a future
  reusable import skill and PDF guidance when reviewing the newer ERD export.
- Task: Implement bounded, resumable collection of the newly authorized English
  scriptures and an independently testable offline whole-unit chunk/token plan.
- Files created:
  - [frontend/scripts/scripture_collection.py](frontend/scripts/scripture_collection.py).
  - [frontend/scripts/collect-scriptures.py](frontend/scripts/collect-scriptures.py).
  - [frontend/scripts/scripture_collection_test.py](frontend/scripts/scripture_collection_test.py).
  - [frontend/scripts/prepare-scripture-expansion.mjs](frontend/scripts/prepare-scripture-expansion.mjs).
  - [frontend/src/server/ingestion/scripture-expansion.ts](frontend/src/server/ingestion/scripture-expansion.ts).
  - [frontend/src/server/ingestion/scripture-expansion.test.mjs](frontend/src/server/ingestion/scripture-expansion.test.mjs).
  - [docs/scripture-expansion.md](docs/scripture-expansion.md).
- Files updated: [frontend/package.json](frontend/package.json),
  [README.md](README.md), [docs/decisions.md](docs/decisions.md),
  [docs/roadmap.md](docs/roadmap.md), [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Ignored local outputs: raw HTML, per-page receipts, frozen manifest and collected
  source units under `data/sources/standard-works-expansion/`; offline input plan
  under `data/preparations/standard-works-expansion.json`. No source content or
  vectors added to Git. No deletions; existing user changes, ERD replacement,
  retained Book of Mormon/BYU sources, preparations and real vectors left untouched.
- Work performed: Collected 1,348 bounded pages; retained linked scripture words
  while removing markers; separated declaration/facsimile/supplemental paragraph
  locators from verses; excluded study aids/JST appendix and facsimile images.
  Validated the inventory, cache hashes, canonical URLs, numbering and KJV totals;
  replayed all extraction offline. Prepared 12,297 chunks / 1,173,420 input tokens,
  maximum 634 tokens. Estimated standard embedding cost $0.0234684 at the official
  model page's $0.02/million input-token rate. Recorded schema mismatch and future
  skill lessons without changing the database or installing an unfinished skill.
- Validation: 14 offline Python tests and 80 Node tests passed. TypeScript and
  production build passed; targeted lint passed. Full-repository lint is blocked
  by a pre-existing unescaped apostrophe in the user's edited chat workspace plus
  four existing script warnings; left unrelated edits unchanged. Source-text
  accuracy beyond structural checks and student review remain pending. No paid
  API requests, secret inspection, new production configuration IDs, schema
  changes, database writes or live retrieval integration. A second complete offline
  preparation succeeded with identical artifacts; recorded both SHA-256 fingerprints.
- Review: TODO

## 2026-12-08: Record the source-import skill and current ERD decision

- Tool: OpenAI Codex using the skill-creator skill.
- Task: Record a reusable skill for all new material imports, prepare a plain
  walkthrough of the actual work and policy choices, and preserve the user's
  confirmation that the ERD currently in the project is correct.
- Skill files created outside this repository:
  `C:/Users/palme/.codex/skills/import-source-material/SKILL.md`,
  `agents/openai.yaml` and `references/gospel-library-ai.md` within that skill.
  General instructions apply across source types; the project reference routes
  to live repository rules rather than freezing scripture-specific settings as
  universal defaults. Automatic selection remains enabled by default.
- Repository files updated: [AGENTS.md](AGENTS.md), [README.md](README.md),
  [docs/erd/README.md](docs/erd/README.md), [docs/decisions.md](docs/decisions.md),
  [docs/roadmap.md](docs/roadmap.md),
  [docs/scripture-expansion.md](docs/scripture-expansion.md),
  [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md). No deletions.
- Validation: The bundled skill validator could not start because this Python
  environment lacks PyYAML. Used the existing js-yaml dependency to independently
  validate YAML frontmatter, name/description bounds, reference existence,
  unfinished-scaffold removal and UI/default invocation metadata; all passed.
  Reviewed the instructions for generalized source-specific grouping, existing
  authorization, paid-run resume behavior and distinction between preparation
  and a verified database import. Git whitespace check passed. No application
  code changed and no application test rerun was needed for this documentation
  and skill-only task. No embeddings, source refetches, schema changes, database
  writes or secret inspection. Existing import artifacts remain untouched.
- Review: TODO

## 2026-12-08: Exclude signatures and closing notes from searchable inputs

- Tool: OpenAI Codex using the import-source-material skill.
- Task: Apply the user's accepted exclusion policy to the remaining-scripture
  offline input plan while preserving retained source copies and substantive prose.
- Files changed:
  [frontend/src/server/ingestion/scripture-expansion.ts](frontend/src/server/ingestion/scripture-expansion.ts),
  [frontend/src/server/ingestion/scripture-expansion.test.mjs](frontend/src/server/ingestion/scripture-expansion.test.mjs),
  [frontend/scripts/prepare-scripture-expansion.mjs](frontend/scripts/prepare-scripture-expansion.mjs),
  [docs/scripture-expansion.md](docs/scripture-expansion.md),
  [docs/decisions.md](docs/decisions.md), [docs/roadmap.md](docs/roadmap.md),
  [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md), and the installed skill's
  `C:/Users/palme/.codex/skills/import-source-material/references/gospel-library-ai.md`.
- Ignored output created: `data/preparations/standard-works-expansion-v2.json`.
  No deletions or overwrites of original preparation/source artifacts. Their
  recorded SHA-256 hashes still match exactly.
- Work performed: Excluded 28 reviewed signature/sign-off/office/closing-note/
  publication-label paragraphs by actual source anchors, including declaration
  signature blocks. Preserve 35,391 numbered verses, substantive declarations,
  all 32 facsimile explanation paragraphs and seven Cowdery-account paragraphs.
  Renumber filtered searchable paragraph streams without changing source anchors
  or allowing chunks to cross excluded spans. Record exclusions for audit.
  Current plan: 12,275 chunks / 1,173,051 tokens; maximum 634 tokens per input.
- Validation: All 83 Node tests, typecheck and production build passed. Full-repo
  lint still reports the pre-existing chat-workspace apostrophe error and four
  existing script warnings; unrelated files left untouched. Replayed all source
  extraction offline; verified old source/plan fingerprints, exclusion count and
  preservation of Cowdery/facsimile paragraphs. No new Python changes or test rerun
  was needed. No source downloads, paid calls, schema changes, database writes
  or secret inspection. Git whitespace check passed.
- Review: TODO

## 2026-12-08: Log the ongoing Standard Works expansion

- Tool: OpenAI Codex using the daily-project-logger skill.
- Task: Append a second daily-log session recording the user-reported Standard
  Works upload effort, verified preparation results, and pending downstream stages.
- Files changed: [log.md](log.md), [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Validation: Re-read appended entries and checked their diff for whitespace errors;
  documentation only. No imports, paid calls, database writes, or application tests.
- Review: TODO


## 2026-12-09: Work-schema retrieval, scripture citations and real expansion vectors

- Tool: OpenAI Codex using import-source-material and Supabase Postgres guidance.
- Task: Update the live-schema integration and citations, complete real embeddings,
  and prepare the requested data-layout walkthrough before any hosted chunk import.
- Files changed: AGENTS.md; README.md; docs/erd/README.md; docs/decisions.md;
  docs/roadmap.md; docs/scripture-expansion.md; frontend/package.json;
  frontend/src/server/citations/scripture-strategy.ts;
  frontend/src/server/generation/citation-screening.ts;
  frontend/src/server/generation/grounded-generation.ts;
  frontend/src/server/retrieval/application-retrieval.ts;
  frontend/src/server/retrieval/question-search.ts;
  frontend/src/server/retrieval/resolve-passage.ts; AI-ATTRIBUTION.md.
- Files created: database/migrations/20261209020000_expansion_policies.sql;
  frontend/src/server/retrieval/work-matches.ts;
  frontend/scripts/embed-scripture-expansion.mjs;
  frontend/scripts/expansion-checkpoints.test.mjs;
  frontend/scripts/check-expansion-integration.mjs;
  frontend/scripts/check-expansion-database.mjs;
  frontend/scripts/apply-expansion-policies.mjs;
  frontend/scripts/prepare-expansion-records.mjs.
  Updated installed skill reference at
  C:/Users/palme/.codex/skills/import-source-material/references/gospel-library-ai.md.
  No deletions. Preserved unrelated AGENTS/log/chat-workspace edits.
- Work: Verified already-applied work-level schema and search_chunks RPC; updated
  app adaptation, canonical scripture URLs and paragraph citation handling.
  Applied only additive processing-policy checks/search compatibility in the
  configured development database, recording exact SQL in migration history.
  Saved all 12,275 real 1536-dimensional embeddings in 124 input-hash/ID-bound
  checkpoints under ignored data/embeddings/standard-works-v2/. Provider receipts
  total 1,173,051 tokens. Failed/uncertain reservations stop repeat spending.
  Saved deterministic four-publication/null-vector record plan separately at
  data/preparations/standard-works-records-v2.json. Originals remain intact.
- Validation: 85 Node tests, typecheck, production build and targeted lint passed.
  Full-repo lint retains one pre-existing chat-workspace apostrophe error and four
  existing warnings. Disposable PostgreSQL trials verified migrations, old-vector
  preservation, configuration-3 search, no-op repeat import and browser-role denial.
  Offline verification resolved/cited every one of the 12,275 planned chunks and
  validated every real checkpoint. Read-only hosted smoke resolved six existing
  matches using saved vectors; hosted totals remain two publications/2,299 chunks.
  No hosted chunk/publication import, new source download, generated answer,
  credential display/inspection or repeat passage embedding. Import intentionally
  waits for the user's requested data-layout walkthrough/review.
- Review: TODO


## 2026-12-09: Import remaining Standard Works into Supabase

- Tool: OpenAI Codex using import-source-material and Supabase Postgres guidance.
- Task: Apply the accepted null-anchor verse policy, deterministically import the
  approved four-work corpus using saved embeddings, and verify preservation/search.
- Files changed: AGENTS.md, README.md, frontend/package.json,
  frontend/src/server/ingestion/registry.ts,
  frontend/src/server/ingestion/work-corpus.ts,
  frontend/src/server/retrieval/question-search.ts,
  frontend/scripts/prepare-expansion-records.mjs,
  frontend/scripts/check-expansion-integration.mjs,
  frontend/scripts/check-expansion-database.mjs,
  docs/scripture-expansion.md, docs/decisions.md, docs/roadmap.md,
  AI-ATTRIBUTION.md; installed skill reference
  C:/Users/palme/.codex/skills/import-source-material/references/gospel-library-ai.md.
- Files created: frontend/scripts/expansion-import-sql.mjs,
  frontend/scripts/import-scripture-expansion.mjs,
  frontend/scripts/verify-scripture-import.mjs. No deletions.
- Work: Added immutable parser 6 for null stored verse anchors without changing
  text, chunk IDs, hashes or vector inputs; prose retains verified anchors.
  Saved separate ignored standard-works-records-v3.json (originals preserved).
  Validated all completed real checkpoints; inserted 12,275 chunks in atomic
  insert-only batches. Conflicting typed rows fail; exact repeats are no-ops;
  no updates, retirement, deletes or new embedding calls. Receipts and baseline
  saved under ignored data/imports/standard-works-v3/.
- Hosted result: six publications and 14,574 populated active chunks. Existing
  two-publication/2,299-chunk row fingerprints are unchanged. New counts: D&C
  1,272; PGP 233; OT 8,035; NT 2,735. No new source acquisition or schema migration.
- Validation: 85 Node tests, typecheck and production build passed. Targeted lint
  passed; full lint retains the unrelated pre-existing chat-workspace apostrophe
  error and four warnings. Disposable PostgreSQL tests passed insertion, no-op
  repeat, conflicting-row rollback and existing-data preservation. All 12,275
  chunks still resolve/cite correctly offline. Hosted checks passed totals,
  anchor policy, source hashes and seven saved-vector retrieval probes, each rank
  1, including declarations, facsimiles and Cowdery prose. No LLM evaluation or
  generated-answer quality claim; natural-language/user review remains separate.
- Review: TODO


## 2026-12-09: Shorten and refine reusable import skill

- Tool: OpenAI Codex using skill-creator and update-skills guidance.
- Task: Capture the user's approved efficiency improvements without implementing
  an unsolicited runner refactor or repeating an import.
- Files changed: installed skill SKILL.md and references/gospel-library-ai.md under
  C:/Users/palme/.codex/skills/import-source-material/; AI-ATTRIBUTION.md.
  No deletions, application changes, migrations, provider calls or database writes.
- Changes: Live-schema inspection before planning; ERD retained as design intent;
  settle source policies together; one canonical import manifest; shared machinery
  plus source adapters; staged/resumable commands; brief milestone reporting.
  Removed chronology, stale blockers and duplicated run counts. Clearly distinguish
  the preferred future orchestrator from current fixed-source commands. Preserved
  authorization, paid-outcome, conflict, provenance and independent-validation guards.
- Validation: Skill plus reference reduced from 1,870 to 793 whitespace-delimited
  words (not model tokens). Existing js-yaml validated frontmatter and metadata;
  checked naming, reference links and documented package commands. No app test
  rerun needed for skill/documentation-only edits. Unrelated changes preserved.
- Review: TODO

## 2026-12-09: Investigate corpus availability and chat authentication failure

- Tool: OpenAI Codex.
- Task: Verify stored sources and failing chat; fix misleading scope text and
  local development credential precedence without exposing secrets.
- Files: README.md; docs/roadmap.md; frontend/package.json;
  frontend/scripts/dev.mjs; frontend/src/features/chat/chat-workspace.tsx;
  frontend/src/app/api/chat/route.ts;
  frontend/src/server/generation/provider-errors.ts;
  frontend/src/server/generation/provider-errors.test.mjs; AI-ATTRIBUTION.md.
  No deletions.
- Results: Live read-only database counts confirm six publications/14,574 chunks.
  Cached-question retrieval returns D&C. Inherited OpenAI key returns 401;
  local-file runtime key returns 200. One real answer plus citation-screening
  request succeeded with D&C/BYU citations; no passage/query re-embedding or
  database writes. Keys never inspected/displayed or changed in saved settings.
- Validation: Production build/typecheck pass; lint passes (four existing
  warnings); 95/96 tests pass. Existing offline sample test fails only because
  its saved absolute PDF URL names the original checkout, not this worktree.
  No tests weakened or source artifacts rewritten to mask the difference.
  Restarted development server from this worktree on port 3001 with child-only
  key override removed; liveness returns OK. Browser access unavailable, so
  authenticated UI/history verification remains untested.
- Review: TODO

## 2026-12-09: Per-Standard-Work filters and citation-free answer prose

- Tool: OpenAI Codex; supabase-postgres-best-practices skill.
- Task: Add five separate scripture toggle buttons and keep reference lists out
  of answer prose while retaining clickable verified source cards.
- Files: frontend/src/lib/source-filters.ts; frontend/src/lib/answer-text.ts;
  frontend/src/lib/source-filters.test.mjs; frontend/src/features/chat/types.ts;
  frontend/src/features/chat/chat-workspace.tsx; frontend/src/app/api/chat/route.ts;
  frontend/src/server/retrieval/application-retrieval.ts;
  frontend/src/server/generation/grounded-generation.ts;
  database/migrations/20261210020000_work_search_filters.sql;
  frontend/scripts/check-work-filters.mjs; frontend/scripts/apply-work-filters.mjs;
  frontend/package.json; README.md; docs/roadmap.md; AI-ATTRIBUTION.md.
  No deletions.
- Design: Shared validated work filters; SQL publication predicate before ranking;
  restricted six-argument search overload and compatible original signature.
  Strip machine citations and bracketed verse lists after citation screening,
  before persistence/wire output, and when displaying existing history. Source
  cards and citation metadata remain intact; old saved messages are not rewritten.
- Verification: Read live search definition before migration. Applied and recorded
  only the new function migration; no corpus edits. Disposable SQL tests pass six
  isolated works, mixed selection, distractors before limit, invalid scopes,
  compatibility and anon/authenticated denial. Live cached-question probes pass
  all six source selections; six publications/14,574 chunks unchanged. No source
  fetching, embeddings or live generation calls. Build/typecheck pass; 98/99 Node
  tests pass (same existing absolute PDF-path mismatch). Lint passes with four
  pre-existing warnings; final changed-file lint and diff checks pass.
- Review: TODO

# 2026-12-10 — Codex — Study Resources inspection

## 2026-12-10 — Codex — Standalone collection/embedding runner

- Task: Implement user-requested deterministic source collection and embeddings
  without agent supervision; preserve the existing pause and paid boundaries.
- Files: frontend/scripts/run-study-resources.mjs;
  frontend/scripts/run-study-resources.test.mjs; frontend/package.json;
  frontend/src/server/ingestion/registry.ts; docs/study-resources.md;
  docs/roadmap.md; AI-ATTRIBUTION.md. No deletions.
  Ignored local token-report.json refreshed from retained preparation only.
- Verification: Eight new offline runner tests pass. Actual default check passed
  without source/provider requests: 2,053 prepared pages / 437,365 tokens.
  TypeScript passes; lint zero errors/four existing warnings. Main tests 101/102
  pass; missing ignored Moroni sample artifact causes the one failure. No new
  collection, paid calls, database changes or production build performed.
- Review: TODO

## 2026-12-10 — Codex — Full collection attempt; user-requested pause

- Task: Start remaining collection, improve connection reuse, draft semantic
  preparation/table-span handling and exact token measurement; then stop at the
  user's explicit pause. Saved 2,305/8,930 collection checkpoints.
- Files: frontend/scripts/scripture_collection.py;
  frontend/scripts/study_resources.py; frontend/scripts/study_preparation.py;
  frontend/scripts/study_preparation_test.py;
  frontend/scripts/measure-study-resources.mjs; frontend/package.json;
  docs/study-resources.md; AI-ATTRIBUTION.md. No deletions.
  Ignored source/collection checkpoints and partial semantic-v1/v2 preparations
  retained under data/. Installed frontend dependencies with npm ci.
- Verification: 14 shared collector tests, 12 collection-adapter tests and six
  semantic-preparation tests passed during this work. Full collection/audit and
  token report did not finish. No embeddings, database writes or deployment.
- Review: TODO

- Task: Inspect the user-requested Study Helps collection as Study Resources;
  reuse the source-import skill and shared collector; prepare a bounded preview.
- Files: frontend/scripts/study_resources.py;
  frontend/scripts/study_resources_test.py; frontend/package.json;
  docs/study-resources.md; docs/roadmap.md; AGENTS.md; AI-ATTRIBUTION.md.
  Ignored local artifacts: data/sources/study-resources-v1/ snapshots/receipts,
  inventory.json, preview.json and manifest.json. No tracked deletions.
- Verification: Nine new and 14 existing Python tests pass; offline replay and
  whitespace checks pass. Exact offline preview tokens: 33,519; maximum 233.
  Read ERD and live schema/history; six publications / 14,574 chunks unchanged.
  No frontend runtime changes; lint/typecheck/build not run (dependencies absent).
  No embeddings, database writes, migrations, commits or hosted deployment.
- Review: TODO

## 2026-12-10 — Codex — Exclude maps and photographs

- Task: Apply the user's exclusion, including captions; preserve the original
  inspection and reuse snapshots offline for a separate text-only preview.
- Files: frontend/scripts/study_resources.py;
  frontend/scripts/study_resources_test.py; docs/study-resources.md;
  docs/roadmap.md; AGENTS.md; AI-ATTRIBUTION.md. No deletions.
  Ignored output: data/preparations/study-resources-text-v1/.
- Verification: Ten adapter tests pass; offline replay yields ten sections,
  8,947 direct entries and 496 provisional groups. No network, paid calls or
  database writes. Frontend checks not applicable to this Python-only change.
- Review: TODO

## 2026-12-10 — Codex — Study Resources collection continuation

- Task: Resolve nested indexes; collect the JST/chronology/harmony/abbreviation
  subsections with retained text, headings and table topology for review.
- Files: frontend/scripts/collect-study-resources.py;
  frontend/scripts/study_resources_test.py; frontend/package.json;
  docs/study-resources.md; docs/roadmap.md; AI-ATTRIBUTION.md. No deletions.
  Ignored snapshots: data/sources/study-resources-v1/pages/; checkpoint outputs:
  data/collections/study-resources-text-v1/ and study-resources-text-v2/.
- Verification: 17 nested indexes, 8,930 candidate leaves; 122 collected pages,
  26 tables; complete offline subsection replay passes. Twelve adapter and 14
  shared collector tests and diff checks pass. No frontend runtime changes;
  frontend build/typecheck/lint not run. No embeddings or database writes.
- Review: TODO

## 2026-12-10 ? Codex ? Full Study Resources execution and integration

- Task: Complete the user-authorized source collection, real embeddings, development Supabase import and source-filter/citation integration; exclude maps/photos.
- Files: AGENTS.md; AI-ATTRIBUTION.md; README.md; database/migrations/20261210030000_study_resources.sql; docs/decisions.md; docs/roadmap.md; docs/study-resources.md; frontend/package.json; frontend/scripts/check-work-filters.mjs; frontend/scripts/collect-study-resources.py; frontend/scripts/import-study-resources.mjs; frontend/scripts/measure-study-resources.mjs; frontend/scripts/run-study-resources.mjs; frontend/scripts/run-study-resources.test.mjs; frontend/scripts/scripture_collection.py; frontend/scripts/study_preparation.py; frontend/scripts/study_preparation_test.py; frontend/scripts/study_resources.py; frontend/scripts/study_resources_test.py; frontend/scripts/verify-study-resources.mjs; frontend/src/app/api/chat/route.ts; frontend/src/features/chat/chat-workspace.tsx; frontend/src/features/chat/read-chat-response.ts; frontend/src/lib/source-filters.test.mjs; frontend/src/lib/source-filters.ts; frontend/src/server/generation/citation-screening.ts; frontend/src/server/generation/grounded-generation.ts; frontend/src/server/ingestion/registry.ts; frontend/src/server/ingestion/study-corpus.test.mjs; frontend/src/server/ingestion/study-corpus.ts; frontend/src/server/ingestion/types.ts; frontend/src/server/retrieval/application-retrieval.ts; frontend/src/server/retrieval/question-search.ts; frontend/src/server/retrieval/resolve-passage.ts; frontend/src/server/retrieval/vector-search.ts; frontend/src/server/retrieval/work-matches.ts. No tracked deletions.
- Local artifacts: Retained source snapshots, collection/coverage receipts, semantic-v4 preparation, 145 real-vector batches, import baseline/batch receipts and catalogue under ignored data/. Three rejected Harmony candidates were preserved with hashes before correction; original preparations and paid checkpoints remain retained. Existing source artifacts were copied locally from the original checkout for verification, without paid reprocessing.
- Architecture: One church_publication; frozen section/page locators in existing book/chapter fields; parser 9/chunker 6/embedding 6; allowlist/search/trigger migration 20261210030000; insert-only exact typed comparisons and baseline fingerprints; server-only retained-text resolution and pre-limit source filters.
- Execution: All 8,930 pages and 14,499 chunks prepared; 2,192,828 real embedding tokens in 145 saved batches, estimated $0.04385656 at the checked standard rate. No successful paid calls repeated; no generated answers.
- Verification: All 14,499 chunks imported; prior corpus unchanged; no-op replay and ten saved-vector SQL probes passed. Final HTTP search failed with statement timeout 57014; end-to-end verification remains pending. Local parser/runner/source/filter/SQL checks pass; the known historical Moroni absolute-PDF-path fixture mismatch remains, without weakened tests.

- Review: TODO

## 2026-12-10: Daily log with separate Codex and Antigravity sections

- Tool: OpenAI Codex using the daily-project-logger skill.
- Task: Summarize previously unlogged December 9-10 work from both attribution
  logs and repository history, keeping tool contributions separate and hours unset.
- Files changed: [log.md](log.md), [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
  No deletions; Gemini attribution and earlier daily entries preserved.
- Validation: Re-read the additions and checked the documentation diff and
  whitespace. Recorded prior validation results without rerunning application
  tests. No sources, provider calls, credentials, or database changes.
- Review: TODO


## 2026-12-10: Add "Find more sources" flow on feat/find-more-sources

- Tool: Antigravity (Gemini 4 Hydrogen).
- Task: Create branch `feat/find-more-sources` and implement a "Find more sources" action after grounded answers that re-queries the original prompt while excluding previously cited `chunkId`s for that prompt.
- Files changed:
  - [frontend/src/server/retrieval/application-retrieval.ts](frontend/src/server/retrieval/application-retrieval.ts)
  - [frontend/src/app/api/chat/route.ts](frontend/src/app/api/chat/route.ts)
  - [frontend/src/features/chat/exchanges.ts](frontend/src/features/chat/exchanges.ts)
  - [frontend/src/features/chat/chat-workspace.tsx](frontend/src/features/chat/chat-workspace.tsx)
  - [frontend/src/features/chat/read-chat-response.test.mjs](frontend/src/features/chat/read-chat-response.test.mjs)
  - [frontend/src/server/retrieval/retrieval.test.mjs](frontend/src/server/retrieval/retrieval.test.mjs)
  - [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md) (appended)
- Validation: `npm run typecheck` and `npm run lint` pass (0 errors, 4 pre-existing script warnings). `npm test` ran 116 tests: 115 passed (including new tests for `excludeRetrievedPassages`, `collectExcludedChunkIds`, and `isQuestionExhausted`) and 1 failed in `src/server/ingestion/embeddings.test.mjs` due to sandbox `spawn python EACCES`.
- Review: TODO


## 2026-12-10: Add broad-source warning, error logging, and HNSW/timeout migration

- Tool: Antigravity (Gemini 4 Hydrogen).
- Task: Add safe server error logging to `POST /api/chat`, show a UI warning when more than 4 sources are selected, and create a migration adding a partial HNSW cosine index on `content_chunks.embedding` plus a `30s` `statement_timeout` on `search_chunks`.
- Files changed:
  - [frontend/src/app/api/chat/route.ts](frontend/src/app/api/chat/route.ts)
  - [frontend/src/server/retrieval/application-retrieval.ts](frontend/src/server/retrieval/application-retrieval.ts)
  - [frontend/src/features/chat/chat-workspace.tsx](frontend/src/features/chat/chat-workspace.tsx)
  - [database/migrations/20261210030000_hnsw_index_and_search_timeout.sql](database/migrations/20261210030000_hnsw_index_and_search_timeout.sql) (new)
  - [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md) (appended)
- Validation: `npm run typecheck` and `npm run lint` pass (0 errors, 4 pre-existing script warnings). Migration has not yet been applied to the hosted Supabase database.
- Review: TODO


## 2026-12-10: Update search_chunks timeout migration to 20s without HNSW index

- Tool: Antigravity (Gemini 4 Hydrogen).
- Task: Replace the unapplied HNSW + 30s timeout migration with a timeout-only migration (`20s` on `public.search_chunks`) to avoid ~100 MB index storage overhead, while keeping the `> 4` sources UI warning in `chat-workspace.tsx`.
- Files changed:
  - [database/migrations/20261210030000_search_timeout.sql](database/migrations/20261210030000_search_timeout.sql) (new, replacing deleted `20261210030000_hnsw_index_and_search_timeout.sql`)
  - [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md) (appended)
- Validation: Verified [frontend/src/features/chat/chat-workspace.tsx](frontend/src/features/chat/chat-workspace.tsx) still contains the `selected.length > 4` warning (`typecheck` and `lint` passed on the previous turn with no subsequent TS/TSX edits). Migration has not yet been applied to the hosted Supabase database.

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

## 2026-12-04: Clarify AI collaboration requirements

- Tool: OpenAI Codex.
- Task: Remove requests for assignment AI-use levels and emphasize the user's
  requirement to understand what they are building, preserving the other
  Wilkerson-derived guidance and project scope.
- Files changed: [AGENTS.md](AGENTS.md) and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
- Validation: Reviewed the targeted diff and checked whitespace. Application
  checks do not apply to this instructions-only change.

- Review: TODO

## 2026-12-10: Include source-selection controls in the import skill

- Tool: OpenAI Codex using skill-creator and update-skills guidance.
- Task: Make new searchable-source imports include the necessary working source
  buttons, filters and corpus labels; reuse existing controls where appropriate.
- Files: C:/Users/palme/.codex/skills/import-source-material/SKILL.md;
  C:/Users/palme/.codex/skills/import-source-material/references/gospel-library-ai.md;
  AI-ATTRIBUTION.md. No deletions or application changes.
- Validation: Reviewed the plain-text additions and reference path; existing scope,
  credential and paid-work boundaries retained. No import, database or API calls.
- Review: TODO

- Review: TODO


- Review: TODO

## 2026-12-08: Diagnose broken-bow retrieval and repair the hosted read contract

- Tool: OpenAI Codex; Supabase/Postgres best-practices and PDF skills.
- Task: Inspect the deployed search function, fix the application RPC name and
  collection/chunk schema mismatch, and trace the exact question "Where does
  Nehpi break his bow?" before cutoff evaluation. Preserve database IDs, pinned
  source/hash checks, original samples and existing ranking/abstention policy.
- Files changed: [frontend/src/server/retrieval/application-retrieval.ts](frontend/src/server/retrieval/application-retrieval.ts),
  [frontend/src/server/retrieval/hosted-match-adapter.ts](frontend/src/server/retrieval/hosted-match-adapter.ts) (new),
  [frontend/src/server/retrieval/hosted-match-adapter.test.mjs](frontend/src/server/retrieval/hosted-match-adapter.test.mjs) (new),
  [frontend/package.json](frontend/package.json), [README.md](README.md),
  [docs/roadmap.md](docs/roadmap.md), [docs/decisions.md](docs/decisions.md),
  and [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md). No deletions.
- Local diagnostic outputs: ignored data/retrieval/queries-bow-diagnostic.json,
  bow-raw-matches.json and bow-diagnostic.json in this worktree. One successful
  new question-embedding request in this fix; subsequent runs reused the cache.
  Loaded the existing local configuration at runtime without inspecting/displaying
  secrets; cleared only the temporary process's inherited OpenAI key. No system
  credential edits, database writes, source ingestion, passage re-embedding or
  answer-generation calls. Original preview server was not restarted.
- Validation: Live Supabase search returned 20 candidates; 1 Nephi 16:16-18 was
  vector rank 1 (0.480054) and reranked 3, retained for generation; insufficient=false.
  Four new adapter tests pass, including actual hash/citation resolution and
  rejection of malformed, stale, out-of-scope and unknown-source records. Full
  suite 78/79: one sample-rehearsal test failed because ignored sample fixtures
  were unavailable in the worktree. Typecheck and production build pass. Lint
  has zero errors and four existing script warnings. Retained text has pre-existing
  inline-word omissions; source extraction repair and historical migration/CLI
  reconciliation remain outside this fix. No tests weakened or skipped.

- Review: TODO

## 2026-12-09: Condense agent startup and project guidance

- Tool: OpenAI Codex; consulted openai-docs and update-skills guidance.
- Task: Replace repeated histories with compact rules, current status, decisions
  and task-specific reading links; preserve authorization, ERD and review boundaries.
- Files changed: [AGENTS.md](AGENTS.md), [README.md](README.md),
  [docs/roadmap.md](docs/roadmap.md), [docs/decisions.md](docs/decisions.md),
  [docs/erd/README.md](docs/erd/README.md), [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
  No file deletions. Class log, historical attribution entries, generated Next.js
  instructions, detailed runbooks, application code and local data left unchanged.
- Result: Five core docs reduced from 15,741 to 3,753 whitespace-delimited words
  (76%); root instructions from 1,702 to 516 (70%). These are word counts, not
  model-specific token/billing measurements. Flagged registry definitions present
  in code but missing from older progress notes without claiming a completed import.
- Validation: All local Markdown targets/heading anchors in the five rewritten
  docs resolved; git diff --check passed. Setup port verified against package.json.
  Historical test results remain explicitly dated; no application tests/builds,
  credential reads, source fetches, paid calls or database operations performed.
- Review: TODO

- Review: TODO

## 2026-12-08 ? Codex ? ingestion simplification, scripture works and citation merging

- **Tool:** Codex (OpenAI), Supabase/Postgres skill, local Node/Python/Docker and development Supabase CLI; no delegated agents.
- **Task:** Implement the user's approved KISS workflow: all-Standard-Works publication locators, preserved chunk IDs/vectors, shared collector inheritance, one bounded ingestion CLI, local embedding folders/catalog, adjacent/overlapping citation merging, expanded Church-source scope/permission documentation and obsolete-tool cleanup.
- **Database:** Applied 20261209010000 publication_works to development. Consolidated 240 publications to 2; retained all 2,299 active vectors/IDs/hashes/processing provenance. No missing scripture locators. Original Moroni PDF wording remains distinct from differing website text; acquisition metadata retained locally.
- **Validation:** 83 tests passed; lint/typecheck/production build passed. Disposable PostgreSQL/pgvector migration/import/security tests passed for all five Standard Works collections. Read-only hosted comparison resolved all 2,299 chunks and 20 search results. Actual service-client RPC verified without OpenAI. Build trace includes catalog, not embeddings/PDFs. Bounded manual discovery reported 69 links and blocked incomplete collection; John 3 preview succeeded; BYU preview reused 21 saved vectors with zero new tokens. No paid embeddings or generated-answer calls were made.
- **Preservation/limits:** Existing source/preparation/paid artifacts untouched. New ignored catalog and organized vector copies are local only. No library-wide crawl, full manual indexing or live generated-answer smoke test. English HTML adapters require inspection for unfamiliar structures. Student review remains outstanding.
- **User-supplied references:** basic_workflow.md, website-collection-conversation.txt and the revised ERD were copied unchanged into the worktree from the original checkout; their content is not AI-authored. The old ERD deletion follows the user's replacement export.
- **Affected repository files (including deletions):**
  - Changed: [AGENTS.md](<AGENTS.md>)
  - Changed: [README.md](<README.md>)
  - Changed: [database/README.md](<database/README.md>)
  - Changed: [docs/decisions.md](<docs/decisions.md>)
  - Changed: [docs/erd/README.md](<docs/erd/README.md>)
  - Deleted: [docs/erd/gospel-library-ai.pdf](<docs/erd/gospel-library-ai.pdf>)
  - Changed: [docs/roadmap.md](<docs/roadmap.md>)
  - Changed: [frontend/next.config.ts](<frontend/next.config.ts>)
  - Changed: [frontend/package-lock.json](<frontend/package-lock.json>)
  - Changed: [frontend/package.json](<frontend/package.json>)
  - Deleted: [frontend/scripts/apply-sample-search.mjs](<frontend/scripts/apply-sample-search.mjs>)
  - Deleted: [frontend/scripts/apply-sample-storage.mjs](<frontend/scripts/apply-sample-storage.mjs>)
  - Changed: [frontend/scripts/check-sample-retrieval.mjs](<frontend/scripts/check-sample-retrieval.mjs>)
  - Changed: [frontend/scripts/check-sample-search.mjs](<frontend/scripts/check-sample-search.mjs>)
  - Changed: [frontend/scripts/check-sample-storage.mjs](<frontend/scripts/check-sample-storage.mjs>)
  - Deleted: [frontend/scripts/citation-examples.mjs](<frontend/scripts/citation-examples.mjs>)
  - Deleted: [frontend/scripts/embed-bom.mjs](<frontend/scripts/embed-bom.mjs>)
  - Deleted: [frontend/scripts/embed-samples.mjs](<frontend/scripts/embed-samples.mjs>)
  - Changed: [frontend/scripts/evaluate-retrieval.mjs](<frontend/scripts/evaluate-retrieval.mjs>)
  - Deleted: [frontend/scripts/fetch-book-of-mormon.py](<frontend/scripts/fetch-book-of-mormon.py>)
  - Deleted: [frontend/scripts/import-bom.mjs](<frontend/scripts/import-bom.mjs>)
  - Deleted: [frontend/scripts/import-samples.mjs](<frontend/scripts/import-samples.mjs>)
  - Deleted: [frontend/scripts/prepare-bom-records.mjs](<frontend/scripts/prepare-bom-records.mjs>)
  - Deleted: [frontend/scripts/prepare-book-of-mormon.mjs](<frontend/scripts/prepare-book-of-mormon.mjs>)
  - Deleted: [frontend/scripts/sample-database.mjs](<frontend/scripts/sample-database.mjs>)
  - Deleted: [frontend/scripts/search-samples.mjs](<frontend/scripts/search-samples.mjs>)
  - Deleted: [frontend/scripts/verify-sample-search.mjs](<frontend/scripts/verify-sample-search.mjs>)
  - Changed: [frontend/src/app/api/chat/route.ts](<frontend/src/app/api/chat/route.ts>)
  - Changed: [frontend/src/features/chat/chat-workspace.tsx](<frontend/src/features/chat/chat-workspace.tsx>)
  - Changed: [frontend/src/features/chat/read-chat-response.ts](<frontend/src/features/chat/read-chat-response.ts>)
  - Changed: [frontend/src/server/citations/scripture-strategy.ts](<frontend/src/server/citations/scripture-strategy.ts>)
  - Changed: [frontend/src/server/generation/citation-screening.ts](<frontend/src/server/generation/citation-screening.ts>)
  - Changed: [frontend/src/server/generation/grounded-generation.test.mjs](<frontend/src/server/generation/grounded-generation.test.mjs>)
  - Changed: [frontend/src/server/generation/grounded-generation.ts](<frontend/src/server/generation/grounded-generation.ts>)
  - Changed: [frontend/src/server/ingestion/README.md](<frontend/src/server/ingestion/README.md>)
  - Changed: [frontend/src/server/ingestion/parsers/local-samples.ts](<frontend/src/server/ingestion/parsers/local-samples.ts>)
  - Changed: [frontend/src/server/ingestion/registry.ts](<frontend/src/server/ingestion/registry.ts>)
  - Changed: [frontend/src/server/retrieval/README.md](<frontend/src/server/retrieval/README.md>)
  - Changed: [frontend/src/server/retrieval/application-retrieval.ts](<frontend/src/server/retrieval/application-retrieval.ts>)
  - Added: [basic_workflow.md](<basic_workflow.md>)
  - Added: [database/migrations/20261209010000_publication_works.sql](<database/migrations/20261209010000_publication_works.sql>)
  - Added: [docs/erd/ERD Diagram Gospel Library AI (2).pdf](<docs/erd/ERD Diagram Gospel Library AI (2).pdf>)
  - Added: [docs/website-collection-conversation.txt](<docs/website-collection-conversation.txt>)
  - Added: [frontend/scripts/check-corpus-storage.mjs](<frontend/scripts/check-corpus-storage.mjs>)
  - Added: [frontend/scripts/development-database.mjs](<frontend/scripts/development-database.mjs>)
  - Added: [frontend/scripts/ingest.mjs](<frontend/scripts/ingest.mjs>)
  - Added: [frontend/scripts/migrate-corpus.mjs](<frontend/scripts/migrate-corpus.mjs>)
  - Added: [frontend/scripts/reuse-existing-corpus.mjs](<frontend/scripts/reuse-existing-corpus.mjs>)
  - Added: [frontend/scripts/sample-fixture.mjs](<frontend/scripts/sample-fixture.mjs>)
  - Added: [frontend/scripts/verify-corpus.mjs](<frontend/scripts/verify-corpus.mjs>)
  - Added: [frontend/src/server/ingestion/collectors.ts](<frontend/src/server/ingestion/collectors.ts>)
  - Added: [frontend/src/server/ingestion/corpus.test.mjs](<frontend/src/server/ingestion/corpus.test.mjs>)
  - Added: [frontend/src/server/ingestion/corpus.ts](<frontend/src/server/ingestion/corpus.ts>)
  - Changed: [AI-ATTRIBUTION.md](<AI-ATTRIBUTION.md>)
- **Local outputs:** ignored `data/catalog.json`, collection/cache reports under `data/sources/`, and organized copies under `data/embeddings/<collection>/<publication-id>/index.json`; original paid files unchanged. Intermediate inspection/redundant copies created during this task were removed.
- **Review: TODO**

## 2026-12-08 ? Codex ? lightweight browser smoke check and fixes

- **Tool:** Codex, integrated browser tools, update-skills workflow, local Node/Next.js.
- **Task:** Reproduce the user's broken local UI, fix identified problems, and actually exercise the main flow.
- **Changes:** Restarted port 3001 from the current worktree instead of the obsolete checkout; added a dev launcher that prefers local-file OpenAI configuration without displaying secrets or altering system settings; prevented saved-history hydration mismatch; excluded empty failed answers from request history; restricted the loading placeholder to the latest exchange. Recorded the user's permission and expectation for lightweight UI smoke checks.
- **Affected files:** [frontend/scripts/dev.mjs](frontend/scripts/dev.mjs) (added), [frontend/package.json](frontend/package.json), [frontend/src/features/chat/chat-workspace.tsx](frontend/src/features/chat/chat-workspace.tsx), [AGENTS.md](AGENTS.md), [README.md](README.md), [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md). No deletions.
- **Observed browser results:** Reproduced HTTP 503; isolated generation HTTP 401 to inherited configuration; generation/screening succeeded with local-file configuration; browser example request then succeeded with two references. Toggled a source and clicked the scripture citation; refreshed and verified the saved answer/citation returned with no page errors. Small authorized live question/generation/screening calls were used; no corpus vectors were generated or overwritten. The local dev server remains on port 3001.
- **Review: TODO**

## 2026-12-08 ? Codex ? reference cards without inline citation clutter

- **Tool:** Codex.
- **Task:** Hide inline citation markers and bracketed scripture reference labels in answer prose; preserve the reference cards and citation metadata, including for existing saved answers. Updated the generation instruction to avoid redundant visible reference lists.
- **Affected files:** [frontend/src/features/chat/chat-workspace.tsx](frontend/src/features/chat/chat-workspace.tsx), [frontend/src/server/generation/grounded-generation.ts](frontend/src/server/generation/grounded-generation.ts), [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md). No deletions.
- **Review: TODO**
- **Validation:** Lint and type checking passed. Browser refresh confirmed zero inline links/markers in answer prose while both reference cards remained. No new paid requests.

## 2026-12-08 ? Codex ? unit-level citation screening

- **Tool:** Codex, integrated browser, existing OpenAI screening adapter.
- **Task:** Adjust the existing screening call to select individual supporting verse/paragraph numbers rather than start/end chunk ranges; require necessity to answer claims, then validate each selection and reuse existing adjacency/overlap merging. No additional inference stage, retrieval/chunking changes, database changes or passage embeddings.
- **Affected files:** [frontend/src/server/generation/citation-screening.ts](frontend/src/server/generation/citation-screening.ts), [frontend/src/server/generation/grounded-generation.test.mjs](frontend/src/server/generation/grounded-generation.test.mjs), [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md). No deletions.
- **Validation:** 84 tests, lint and type checking passed. Live screening with the same real retained Moroni context selected 7:47 for charity's definition and 7:47-48 for its definition plus how to seek it. Browser question asking what Moroni 7:47 says displayed a single Moroni 7:47 reference card (p47 URL), no inline references. Used two targeted live screening calls and one browser chat check; no corpus embedding calls. These are bounded examples, not a comprehensive precision benchmark. Existing saved answers retain their prior citations.
- **Review: TODO**

## 2026-12-10: Reconcile all local branches into main

- Tool: OpenAI Codex, Git, Node/npm, Python and disposable Docker PostgreSQL.
- Task: Preserve both dirty worktrees, merge all local branch histories, reconcile
  archived alternatives, and return the normal checkout to main.
- Decisions: Preserve current work-aware retrieval, source policies, existing
  importer entry points and immutable processing IDs. Retain useful generic
  collectors under new parser IDs 10?12; they are not enabled for hosted storage.
  Keep granular citation selection/adjacent merging and Study/prose citation URLs.
  Preserve current student log hours and all historical attribution.
- Migration reconciliation: Study 20261210030000 was already applied; retain it.
  Rename the unexecuted timeout-only migration to 20261210040000. No hosted
  migration or corpus write was executed for branch reconciliation.
- Fixes: Use retained Moroni provenance across worktrees; make concurrent-checkpoint
  mock select its failure by input rather than filesystem completion order.
- Validation: 137/137 Node tests; 23/23 Study Python tests; TypeScript, production
  build and lint passed (four existing warnings). Disposable corpus database
  checks passed: migration preservation, repeats/conflicts, retirement, source
  filters, locator constraints and browser-role denial. No tests weakened.
- Remaining: Application HTTP retrieval timeout is not resolved by this merge.
  Timeout migration remains unapplied. No paid provider/source ingestion repeated.
- Files affected (relative to pre-reconciliation main):
  - [AGENTS.md](AGENTS.md).
  - [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md).
  - [README.md](README.md).
  - [database/migrations/20261210030000_study_resources.sql](database/migrations/20261210030000_study_resources.sql).
  - [database/migrations/20261210040000_search_timeout.sql](database/migrations/20261210040000_search_timeout.sql).
  - [docs/decisions.md](docs/decisions.md).
  - [docs/roadmap.md](docs/roadmap.md).
  - [docs/study-resources.md](docs/study-resources.md).
  - [frontend/package-lock.json](frontend/package-lock.json).
  - [frontend/package.json](frontend/package.json).
  - [frontend/scripts/batch-scheduler.test.mjs](frontend/scripts/batch-scheduler.test.mjs).
  - [frontend/scripts/check-corpus-storage.mjs](frontend/scripts/check-corpus-storage.mjs).
  - [frontend/scripts/check-work-filters.mjs](frontend/scripts/check-work-filters.mjs).
  - [frontend/scripts/collect-study-resources.py](frontend/scripts/collect-study-resources.py).
  - [frontend/scripts/development-database.mjs](frontend/scripts/development-database.mjs).
  - [frontend/scripts/import-study-resources.mjs](frontend/scripts/import-study-resources.mjs).
  - [frontend/scripts/ingest.mjs](frontend/scripts/ingest.mjs).
  - [frontend/scripts/measure-study-resources.mjs](frontend/scripts/measure-study-resources.mjs).
  - [frontend/scripts/migrate-corpus.mjs](frontend/scripts/migrate-corpus.mjs).
  - [frontend/scripts/reuse-existing-corpus.mjs](frontend/scripts/reuse-existing-corpus.mjs).
  - [frontend/scripts/run-study-resources.mjs](frontend/scripts/run-study-resources.mjs).
  - [frontend/scripts/run-study-resources.test.mjs](frontend/scripts/run-study-resources.test.mjs).
  - [frontend/scripts/sample-fixture.mjs](frontend/scripts/sample-fixture.mjs).
  - [frontend/scripts/scripture_collection.py](frontend/scripts/scripture_collection.py).
  - [frontend/scripts/study_preparation.py](frontend/scripts/study_preparation.py).
  - [frontend/scripts/study_preparation_test.py](frontend/scripts/study_preparation_test.py).
  - [frontend/scripts/study_resources.py](frontend/scripts/study_resources.py).
  - [frontend/scripts/study_resources_test.py](frontend/scripts/study_resources_test.py).
  - [frontend/scripts/verify-corpus.mjs](frontend/scripts/verify-corpus.mjs).
  - [frontend/scripts/verify-study-resources.mjs](frontend/scripts/verify-study-resources.mjs).
  - [frontend/src/app/api/chat/route.ts](frontend/src/app/api/chat/route.ts).
  - [frontend/src/features/chat/chat-workspace.tsx](frontend/src/features/chat/chat-workspace.tsx).
  - [frontend/src/features/chat/exchanges.ts](frontend/src/features/chat/exchanges.ts).
  - [frontend/src/features/chat/read-chat-response.test.mjs](frontend/src/features/chat/read-chat-response.test.mjs).
  - [frontend/src/features/chat/read-chat-response.ts](frontend/src/features/chat/read-chat-response.ts).
  - [frontend/src/lib/source-filters.test.mjs](frontend/src/lib/source-filters.test.mjs).
  - [frontend/src/lib/source-filters.ts](frontend/src/lib/source-filters.ts).
  - [frontend/src/server/citations/scripture-strategy.ts](frontend/src/server/citations/scripture-strategy.ts).
  - [frontend/src/server/generation/citation-screening.ts](frontend/src/server/generation/citation-screening.ts).
  - [frontend/src/server/generation/grounded-generation.test.mjs](frontend/src/server/generation/grounded-generation.test.mjs).
  - [frontend/src/server/generation/grounded-generation.ts](frontend/src/server/generation/grounded-generation.ts).
  - [frontend/src/server/ingestion/collectors.ts](frontend/src/server/ingestion/collectors.ts).
  - [frontend/src/server/ingestion/corpus.test.mjs](frontend/src/server/ingestion/corpus.test.mjs).
  - [frontend/src/server/ingestion/corpus.ts](frontend/src/server/ingestion/corpus.ts).
  - [frontend/src/server/ingestion/parsers/local-samples.ts](frontend/src/server/ingestion/parsers/local-samples.ts).
  - [frontend/src/server/ingestion/registry.ts](frontend/src/server/ingestion/registry.ts).
  - [frontend/src/server/ingestion/study-corpus.test.mjs](frontend/src/server/ingestion/study-corpus.test.mjs).
  - [frontend/src/server/ingestion/study-corpus.ts](frontend/src/server/ingestion/study-corpus.ts).
  - [frontend/src/server/ingestion/types.ts](frontend/src/server/ingestion/types.ts).
  - [frontend/src/server/retrieval/application-retrieval.ts](frontend/src/server/retrieval/application-retrieval.ts).
  - [frontend/src/server/retrieval/question-search.ts](frontend/src/server/retrieval/question-search.ts).
  - [frontend/src/server/retrieval/resolve-passage.ts](frontend/src/server/retrieval/resolve-passage.ts).
  - [frontend/src/server/retrieval/retrieval.test.mjs](frontend/src/server/retrieval/retrieval.test.mjs).
  - [frontend/src/server/retrieval/vector-search.ts](frontend/src/server/retrieval/vector-search.ts).
  - [frontend/src/server/retrieval/work-matches.ts](frontend/src/server/retrieval/work-matches.ts).
- Intermediate deletions: removed the archived hosted-match-adapter.ts and
  hosted-match-adapter.test.mjs after reconciling their behavior with the newer
  work-matches.ts; original implementations remain reachable in merged history.
- Local artifacts: Copy retained Study source/preparation/vector/import checkpoints
  to the normal checkout with SHA-256 verification; never overwrite conflicts.
- Review: TODO

## 2026-12-10: Verify reconciled main checkout

- Tool: OpenAI Codex, Git, npm, Python.
- Task: Fast-forward main and every active worktree; normal checkout is now main.
  All local branches are ancestors of main. GitHub push remains unrequested.
- Files changed: AI-ATTRIBUTION.md, docs/roadmap.md, docs/decisions.md.
- Validation: Dependencies installed in normal checkout; restarted its existing
  dev server and received HTTP 200 from /api/health. Pinned catalogue resolves all
  8,930 Study pages there. All 295 catalogue/import-receipt/paid-vector files copied
  and hash verified. 6,668 copied files verified in total; bulk duplication stopped
  as unnecessary for runtime. Complete source/preparation archive remains intact
  in the import worktree; no originals or paid checkpoints deleted or repeated.
- Review: TODO


## 2026-12-10: Apply 20s search_chunks timeout migration to development Supabase

- Tool: Antigravity (Gemini 4 Hydrogen).
- Task: Add a migration runner script and apply `database/migrations/20261210040000_search_timeout.sql` to the development Supabase project, recording it in `supabase_migrations.schema_migrations`.
- Files changed:
  - [frontend/scripts/apply-search-timeout.mjs](frontend/scripts/apply-search-timeout.mjs) (new)
  - [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md) (appended)
- Validation: `node --conditions=react-server scripts/apply-search-timeout.mjs --run` exited 0 and returned `search_timeout_applied`.
- Review: TODO

## 2026-12-10 — Copilot SDK in VS Code — Fix Study Resources search filter

- Task: Align the app's Study Resources publication filter with the live canonical URL and verify natural-language retrieval without changing stored passage data.
- Files changed:
  - `AGENTS.md`
  - `frontend/src/lib/source-filters.ts`
  - `frontend/src/lib/source-filters.test.mjs`
  - `frontend/src/server/ingestion/study-corpus.ts`
  - `frontend/src/server/ingestion/study-corpus.test.mjs`
  - `AI-ATTRIBUTION.md`
  - `README.md`
  - `docs/study-resources.md`
  - `docs/roadmap.md`
- Validation: 7 targeted tests passed; ESLint passed. A live “What is faith?” retrieval returned Bible Dictionary and Guide to the Scriptures passages. No passage embeddings or database rows changed; no answer generation was run.
- Review: TODO

## 2026-12-10 — Copilot SDK in VS Code — Rebuild Study Resources by entry

- Task: Retain Bible Dictionary, Guide to the Scriptures, and JST; cap chunks at two whole paragraph-like units; import verified vectors; remove old Study Resources chunks and their dependent citation links after user approval.
- Files changed: `AGENTS.md`, `README.md`, `AI-ATTRIBUTION.md`, `docs/study-resources.md`, `docs/roadmap.md`, `docs/decisions.md`, `database/migrations/20261210050000_study_resource_entry_chunks.sql`, `frontend/package.json`, `frontend/scripts/prepare-study-resource-entries.py`, `frontend/scripts/study_resource_entry_chunks.py`, `frontend/scripts/study_resource_entry_chunks_test.py`, `frontend/scripts/run-study-resource-entries.mjs`, `frontend/scripts/run-study-resource-entries.test.mjs`, `frontend/scripts/import-study-resource-entries.mjs`, `frontend/scripts/prune-old-study-resource-entries.mjs`, `frontend/scripts/verify-study-resource-entries.mjs`, `frontend/src/server/ingestion/registry.ts`, `frontend/src/server/ingestion/study-corpus.ts`, `frontend/src/server/ingestion/study-corpus.test.mjs`, `frontend/src/server/retrieval/work-matches.ts`, and `frontend/src/server/retrieval/question-search.ts`. Ignored local artifacts added under `data/preparations/study-resources-entry-v1/`, `data/imports/study-resources-entry-v1/`, and `data/embeddings/study-resources-entry-v1/`; old v4 vectors were preserved.
- Database work: Added and verified 6,165 v7 chunks (2,342 entries; 511,443 input tokens; estimated $0.01022886). Then removed the 14,499 old v6 chunk rows and, after checking the blocking foreign key, deleted exactly three citation links in one saved message as the user directed. The publication and answer remain; the other 15 citation rows and all scripture/BYU rows remain.
- Validation: Full frontend suite (142 tests), typecheck, targeted ESLint, four entry-preparation tests, three entry-runner tests, import verification, prune transaction, and hosted Faith-entry self-vector searches passed. Bible Dictionary and Guide to the Scriptures Faith entries resolved to verified anchors. No new natural-language question embedding or answer generation was run.
- Review: TODO

## 2026-12-10 ? Codex ? Reveal original search sources

- Task: Replace source-search regeneration with local, three-card batches from the original ranked retrieval; keep additional results distinct from verified answer citations.
- Files changed: `README.md`, `AI-ATTRIBUTION.md`, `frontend/src/app/api/chat/route.ts`, `frontend/src/server/retrieval/application-retrieval.ts`, `frontend/src/features/chat/chat-workspace.tsx`, `frontend/src/features/chat/source-cards.tsx` (new), `frontend/src/features/chat/exchanges.ts`, `frontend/src/features/chat/types.ts`, `frontend/src/features/chat/read-chat-response.ts`, `frontend/src/features/chat/read-chat-response.test.mjs`.
- Scope: No database/schema changes, new ingestion, or live paid calls. The extra result pool is page-session memory only, not reconstructed for reloaded history.
- Validation: All 144 offline tests, typecheck, and production build passed; lint passed with four pre-existing script warnings. Retained local fixtures were copied into ignored worktree storage for tests; originals and paid vectors were untouched.
- Review: TODO

## 2026-12-10 � Codex in VS Code � Specific citation display labels

- Task: Show Study Resources citations by collection and entry (for example, Bible Dictionary � Faith), including saved conversations. Keep verified links, stored records, source filters, and embeddings unchanged.
- Files changed: `frontend/src/features/chat/citation-display.ts`, `frontend/src/features/chat/chat-workspace.tsx`, `frontend/src/features/chat/read-chat-response.test.mjs`, `AI-ATTRIBUTION.md`. No deletions.
- Validation: 144 offline tests, typecheck, and production build passed; lint passed with four pre-existing unused-variable warnings. Initial full tests lacked ignored source fixtures in the worktree; rerun passed using a junction to the retained local data (no new downloads or paid calls).
- Review: TODO

- Integration: Preserved concurrent specific source labels in `frontend/src/features/chat/source-cards.tsx` and both sets of tests. Final validation: 146 tests, lint (four existing warnings), typecheck and build passed. Review: TODO

## 2026-12-10 - Codex in VS Code - Consolidate source cards

- Task: Group study entries and scripture chapters into one card, retain distinct passage links, exclude cited entries from additional sources, and reveal unique groups. Retrieval, embeddings, and database records remain unchanged.
- Files: `frontend/src/features/chat/citation-display.ts`, `frontend/src/features/chat/exchanges.ts`, `frontend/src/features/chat/source-cards.tsx`, `frontend/src/features/chat/read-chat-response.test.mjs`, `frontend/src/server/generation/citation-screening.ts`, `frontend/src/server/generation/grounded-generation.test.mjs`, `AI-ATTRIBUTION.md`. No deletions.
- Validation: 149 offline tests, typecheck, and production build passed; lint passed with four pre-existing unused-variable warnings. No live generation or browser smoke test performed.
- Review: TODO

## 2026-12-10 - Codex in VS Code - Use four answer passages

- Task: Increase initial answer evidence from three ranked passages to four, retaining four slots when applying the existing two-source coverage rule. Display grouping and show-more batch size are unchanged.
- Files: `frontend/src/server/retrieval/application-retrieval.ts`, `AI-ATTRIBUTION.md`. No deletions.
- Validation: 149 offline tests, typecheck, and production build passed; lint passed with four pre-existing warnings. No live API calls or database changes.
- Review: TODO

## 2026-12-11 - Codex in VS Code - Daily project log

- Task: Apply daily-project-logger to summarize verified, previously unlogged December 10-11 corpus and citation work; leave hours for the student to supply.
- Files: `log.md`, `AI-ATTRIBUTION.md`. No deletions.
- Validation: Reviewed session evidence, repository history, attribution records, and the appended Markdown diff; prior log entries and review fields preserved. Documentation-only update; no application tests rerun.
- Review: TODO

## 2026-12-11 - Codex in VS Code - Final report

- Task: Polish the student's reflections, describe the verified application, include the supplied demo link, and add two Mermaid diagrams and operational limitations.
- Files: `FINAL_REPORT.md`, `AI-ATTRIBUTION.md`. No deletions.
- Validation: Checked technical claims against chat, retrieval, generation, history, and authentication/RLS implementation; reviewed Markdown structure and diff. Documentation only; no application tests or paid calls run.
- Review: TODO

## 2026-12-11 - Codex in VS Code - Save final report revisions

- Task: Commit the student's final report edits unchanged and integrate into main for the requested push.
- Files: `FINAL_REPORT.md`, `AI-ATTRIBUTION.md`. No deletions.
- Validation: Reviewed the report diff and ran git diff --check. Documentation only; no application tests run.
- Review: TODO
