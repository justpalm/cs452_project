# AI attribution log

This log records AI-assisted work separately from the development roadmap and
daily class project log. Review fields belong to the student and remain `TODO`
until the work has been reviewed personally.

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
