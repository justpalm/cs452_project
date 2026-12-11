# AI attribution log (Gemini)

This log records Gemini-assisted work separately from [AI-ATTRIBUTION.md](AI-ATTRIBUTION.md),
which Gemini never edits. Review fields belong to the student and remain `TODO`
until the work has been reviewed personally.

## 2026-12-09: Worktree setup and Step 1 — Database migration & RLS

- Tool: Gemini (Antigravity).
- Task: Set up the `login_setup` worktree (`frontend/.env.local` copied without reading/displaying secrets; `npm ci` installed in `frontend/`), document Gemini's separate attribution log in `README.md`, and implement Step 1 (ERD tables `users`, `conversations`, `messages`, `citations`, `auth.users` sync trigger, cascade/restrict foreign keys, indexes, grants, and owner-only RLS).
- Files changed:
  - [README.md](README.md)
  - [AI-ATTRIBUTION-GEMINI.md](AI-ATTRIBUTION-GEMINI.md)
  - [database/migrations/20261210010000_auth_and_history.sql](database/migrations/20261210010000_auth_and_history.sql)
  - [database/tests/auth_and_history.sql](database/tests/auth_and_history.sql)
  - [frontend/scripts/check-auth-history-db.mjs](frontend/scripts/check-auth-history-db.mjs)
  - [frontend/scripts/apply-auth-history-migration.mjs](frontend/scripts/apply-auth-history-migration.mjs)
- Validation:
  - `npm ci` in `frontend/` exited 0 (573 packages installed).
  - `node scripts/check-auth-history-db.mjs` passed against a disposable `pgvector/pgvector` Docker container, verifying `auth.users` sync trigger, check/unique constraints, `ON DELETE CASCADE` (`conversations` -> `messages` -> `citations`), `ON DELETE RESTRICT` (`citations.chunk_id` -> `content_chunks`), `anon` denial, and cross-user owner-only RLS isolation.
  - `node scripts/apply-auth-history-migration.mjs --run` returned `auth_and_history_applied` on Supabase project `ccvxbezixnmbphxnvhur`; read-only queries confirmed all 6 migrations recorded and RLS enabled on `users`, `conversations`, `messages`, `citations` (plus existing `publications`, `content_chunks`).
- Review: TODO

## 2026-12-09: Step 2 — Supabase Auth SSR, /login, /auth/confirm, and route protection

- Tool: Gemini (Antigravity).
- Task: Install `@supabase/ssr`, add browser/server/proxy Supabase clients, implement email/password sign-in and sign-up with `display_name` (`Username`), implement `/auth/confirm` email verification handler, redirect unauthenticated `/` to `/login` while keeping `/status` and `/api/health*` public, return HTTP 401 on unauthenticated `/api/chat` requests, and add sign-out and current user display in the sidebar.
- Files changed:
  - [frontend/package.json](frontend/package.json)
  - [frontend/package-lock.json](frontend/package-lock.json)
  - [frontend/src/lib/supabase/client.ts](frontend/src/lib/supabase/client.ts)
  - [frontend/src/lib/auth-paths.ts](frontend/src/lib/auth-paths.ts)
  - [frontend/src/lib/auth-paths.test.mjs](frontend/src/lib/auth-paths.test.mjs)
  - [frontend/src/server/supabase/server.ts](frontend/src/server/supabase/server.ts)
  - [frontend/src/server/supabase/proxy.ts](frontend/src/server/supabase/proxy.ts)
  - [frontend/src/proxy.ts](frontend/src/proxy.ts)
  - [frontend/src/app/auth/confirm/route.ts](frontend/src/app/auth/confirm/route.ts)
  - [frontend/src/features/auth/login-form.tsx](frontend/src/features/auth/login-form.tsx)
  - [frontend/src/app/login/page.tsx](frontend/src/app/login/page.tsx)
  - [frontend/src/app/page.tsx](frontend/src/app/page.tsx)
  - [frontend/src/features/chat/chat-workspace.tsx](frontend/src/features/chat/chat-workspace.tsx)
  - [frontend/src/app/api/chat/route.ts](frontend/src/app/api/chat/route.ts)
- Validation:
  - `npm run lint` passed (0 errors, 4 pre-existing script warnings).
  - `npm run typecheck` passed.
  - `npm test`: 87/88 passed (including all 3 tests in `src/lib/auth-paths.test.mjs`); 1 pre-existing failure in `src/server/ingestion/embeddings.test.mjs` due to gitignored `data/` not being present in this worktree.
  - `npm run build` passed (`next build` compiled and recognized `Proxy (Middleware)`, `/login`, `/auth/confirm`, `/`, `/status`, `/api/chat`, `/api/health`, `/api/health/database`).
- Review: TODO


## 2026-12-10: Step 3 — Database-backed conversation history, citations, rename & delete

- Tool: Gemini (Antigravity).
- Task: Remove `localStorage` from `ChatWorkspace` without importing old browser history; add `server-only` history CRUD and service-role citation resolution (`content_chunks` + `publications` + existing citation strategies); add `/api/conversations` (`GET`, `POST`) and `/api/conversations/[id]` (`GET`, `PATCH`, `DELETE`); update `POST /api/chat` to validate `conversationId`, load server-side history, atomically persist completed user/assistant turns and deduplicated `citations` (including `insufficient` replies with 0 citations), and return `conversationId` in JSON and `<meta>`; update `page.tsx` and `ChatWorkspace` with `?c=` URL state sync, inline Rename & Delete with confirmation, and `"Saved to your account"` footer copy.
- Files changed:
  - [frontend/package.json](frontend/package.json)
  - [frontend/src/features/chat/types.ts](frontend/src/features/chat/types.ts)
  - [frontend/src/features/chat/exchanges.ts](frontend/src/features/chat/exchanges.ts)
  - [frontend/src/features/chat/read-chat-response.ts](frontend/src/features/chat/read-chat-response.ts)
  - [frontend/src/features/chat/read-chat-response.test.mjs](frontend/src/features/chat/read-chat-response.test.mjs)
  - [frontend/src/features/chat/chat-workspace.tsx](frontend/src/features/chat/chat-workspace.tsx)
  - [frontend/src/server/history/validation.ts](frontend/src/server/history/validation.ts)
  - [frontend/src/server/history/citation-resolver.ts](frontend/src/server/history/citation-resolver.ts)
  - [frontend/src/server/history/conversations.ts](frontend/src/server/history/conversations.ts)
  - [frontend/src/server/history/history.test.mjs](frontend/src/server/history/history.test.mjs)
  - [frontend/src/app/api/conversations/route.ts](frontend/src/app/api/conversations/route.ts)
  - [frontend/src/app/api/conversations/[id]/route.ts](frontend/src/app/api/conversations/[id]/route.ts)
  - [frontend/src/app/api/chat/route.ts](frontend/src/app/api/chat/route.ts)
  - [frontend/src/app/page.tsx](frontend/src/app/page.tsx)
  - [AI-ATTRIBUTION-GEMINI.md](AI-ATTRIBUTION-GEMINI.md)
- Validation:
  - `npm run lint` passed (0 errors, 4 pre-existing script warnings).
  - `npm run typecheck` passed.
  - `npm run build` passed (`next build` generated `/`, `/api/chat`, `/api/conversations`, `/api/conversations/[id]`, `/login`, `/auth/confirm`, `/status`, `/api/health`, `/api/health/database`).
  - `npm test`: 93/94 passed (including all 5 new tests in `src/server/history/history.test.mjs` and all 3 tests in `src/features/chat/read-chat-response.test.mjs`); 1 pre-existing failure in `src/server/ingestion/embeddings.test.mjs` due to missing gitignored `data/samples/` in this worktree.
- Review: TODO

## 2026-12-10: Color theme system (Forest default + 5 selectable themes)

- Tool: Gemini (Antigravity).
- Task: Set up `color_theme` worktree (`npm ci` in `frontend/`), replace hardcoded green UI colors with semantic CSS theme tokens in `globals.css` keeping the existing green palette (`Forest`) as default, add 5 selectable themes (`Sapphire`, `Ocean`, `Midnight`, `Parchment`, `Garnet`), add a collapsible, stationary-anchor `ThemeSwitcher` with staggered spring expand/collapse animation and `localStorage` persistence + pre-paint init script across `/`, `/login`, and `/status`, refine the top-left sidebar wordmark and remove the top "Current corpus" notice banner in `ChatWorkspace`, and update focus outlines and shadcn surface/primary tokens while preserving auth and history behavior.
- Files changed:
  - [frontend/package.json](frontend/package.json)
  - [frontend/src/lib/theme.ts](frontend/src/lib/theme.ts)
  - [frontend/src/lib/theme.test.mjs](frontend/src/lib/theme.test.mjs)
  - [frontend/src/app/globals.css](frontend/src/app/globals.css)
  - [frontend/src/app/layout.tsx](frontend/src/app/layout.tsx)
  - [frontend/src/components/theme-switcher.tsx](frontend/src/components/theme-switcher.tsx)
  - [frontend/src/features/auth/login-form.tsx](frontend/src/features/auth/login-form.tsx)
  - [frontend/src/features/chat/chat-workspace.tsx](frontend/src/features/chat/chat-workspace.tsx)
  - [frontend/src/app/status/page.tsx](frontend/src/app/status/page.tsx)
  - [AI-ATTRIBUTION-GEMINI.md](AI-ATTRIBUTION-GEMINI.md)
- Validation:
  - `npm ci --no-audit --no-fund` in `frontend/` exited 0 (575 packages installed).
  - `npm run lint` passed (0 errors, 4 pre-existing script warnings).
  - `npm run typecheck` passed.
  - `npm test`: 96/97 passed (including all 3 new tests in `src/lib/theme.test.mjs`); 1 pre-existing failure in `src/server/ingestion/embeddings.test.mjs` due to missing gitignored `data/samples/moroni-7/chunks.json` in this worktree.
  - `npm run build` passed.
- Review: TODO


## 2026-12-10: Workspace polish & 500-char prompt cap

- Tool: Gemini (Antigravity).
- Task: Remove the duplicate `Grounded · Balanced` header pill in `ChatWorkspace`, add a sticky top header (`sticky top-0 z-10`) displaying the active conversation title on the left when a conversation is open while keeping `ThemeSwitcher` anchored at the top of `<main>` (`absolute top-3.5`) so it does not scroll with the conversation, add `MAX_QUESTION_LENGTH = 500` enforced in both `ChatWorkspace` (with a live `X / 500` counter) and `POST /api/chat`, convert source checkboxes into compact `aria-pressed` pill toggles with conditional empty-source help text, condense the sidebar account footer into two rows, replace the single example card with 3 starter prompt chips, and update `icon.svg` to the default Forest green (`#254e42`).
- Files changed:
  - [frontend/src/features/chat/exchanges.ts](frontend/src/features/chat/exchanges.ts)
  - [frontend/src/app/api/chat/route.ts](frontend/src/app/api/chat/route.ts)
  - [frontend/src/features/chat/chat-workspace.tsx](frontend/src/features/chat/chat-workspace.tsx)
  - [frontend/src/app/icon.svg](frontend/src/app/icon.svg)
  - [AI-ATTRIBUTION-GEMINI.md](AI-ATTRIBUTION-GEMINI.md)
- Validation:
  - `npm run lint` passed (0 errors, 4 pre-existing script warnings).
  - `npm run typecheck` passed.
  - `npm test`: 96/97 passed; 1 pre-existing failure in `src/server/ingestion/embeddings.test.mjs` due to missing gitignored `data/samples/moroni-7/chunks.json` in this worktree.
  - `npm run build` passed.
  - Live browser check at `http://localhost:3002/` (`1280×800`) confirmed header cleanup, 3 starter chips + `0 / 500` → `47 / 500` counter, `aria-pressed` source pill toggles + empty-selection warning, and compact two-row sidebar footer.
- Review: TODO

## 2026-12-10: First-login 6-step tutorial & Help replay (rebased onto main)

- Tool: Gemini (Antigravity).
- Task: Fast-forward `tutorial_onboarding_flow` to `main` (including the 6-palette `ThemeSwitcher` and UI polish), implement the 6-screen first-login tutorial (`Welcome`, `Select`, `Ask`, `Verify`, `Expand`, `Try`) using `--study-*` theme tokens so all 6 palettes apply automatically, lightweight CSS/typing animations with `prefers-reduced-motion` support, Back/Next/progress/Skip controls, `Help -> Replay tutorial` next to `ThemeSwitcher`, per-user completion/dismissal persistence (`user_metadata.tutorial_completed_at` + per-user `localStorage` fallback), and default `ChatWorkspace` source selection to `["bofm"]` only.
- Files changed:
  - [frontend/package.json](frontend/package.json)
  - [frontend/src/app/globals.css](frontend/src/app/globals.css)
  - [frontend/src/app/page.tsx](frontend/src/app/page.tsx)
  - [frontend/src/features/chat/chat-workspace.tsx](frontend/src/features/chat/chat-workspace.tsx)
  - [frontend/src/features/tutorial/tutorial-steps.ts](frontend/src/features/tutorial/tutorial-steps.ts)
  - [frontend/src/features/tutorial/tutorial-storage.ts](frontend/src/features/tutorial/tutorial-storage.ts)
  - [frontend/src/features/tutorial/tutorial-modal.tsx](frontend/src/features/tutorial/tutorial-modal.tsx)
  - [frontend/src/features/tutorial/tutorial.test.mjs](frontend/src/features/tutorial/tutorial.test.mjs)
  - [AI-ATTRIBUTION-GEMINI.md](AI-ATTRIBUTION-GEMINI.md)
- Validation:
  - `npm run lint` passed (0 errors, 4 pre-existing script warnings).
  - `npm run typecheck` passed.
  - `npm test`: 104/105 passed (including `tutorial.test.mjs` and `theme.test.mjs`); 1 pre-existing failure in `src/server/ingestion/embeddings.test.mjs` due to missing gitignored `data/samples/moroni-7/chunks.json`.
  - `npm run build` passed.
- Review: TODO