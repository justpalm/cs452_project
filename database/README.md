# Database

Supabase provides the planned PostgreSQL database. Its pgvector extension will
hold embeddings alongside publication metadata and chunk references.

- [migrations/](./migrations/): reviewed, ordered schema changes.
- [seeds/](./seeds/): small, permitted development fixtures.

## Development setup

The development project is `ccvxbezixnmbphxnvhur`. Migration
[`20261204062616_enable_pgvector.sql`](migrations/20261204062616_enable_pgvector.sql)
was applied through Supabase MCP on 2026-12-03 (America/Denver; the migration ID
uses UTC). It installs pgvector in `extensions` and creates `public.database_health()`.
No application tables or persistent test data are created.

The health function compares fixed three-dimensional vectors, returns their
distances, and runs as the caller (`SECURITY INVOKER`) with an empty search path.
The `PUBLIC` execute grant is revoked; `anon` and `authenticated` are explicitly
allowed to execute it. It accepts no arguments and reads no application data.
These artificial vectors do not select the future embedding model or dimensions.

For a new Supabase development project:

1. Inspect its existing extensions and migrations before applying anything.
2. Apply the migration above using Supabase MCP `apply_migration`, or the SQL
   editor for a manual setup. MCP records migration history; SQL editor execution
   alone does not. Do not reapply it to the already-configured development project.
3. Run [`tests/pgvector.sql`](tests/pgvector.sql) using MCP `execute_sql`, the SQL
   editor, or psql. It raises an exception for incorrect distances or nearest-vector
   order, tests as `anon`, and rolls back without persistent fixtures. Run the
   complete script as an administrative connection that can `SET ROLE anon`.
4. Copy the application's environment example to its ignored local environment
   file and set `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from that project's connection settings.
   Use an active publishable key, not a privileged secret key.
5. Restart Next.js and use **Check database connection** on the home page.

The application calls the fixed SQL function via the Supabase Data API with the
anonymous role. The server verifies expected cosine distances of 0, 1, and 2,
and Euclidean distance 5, rather than treating an HTTP response alone as success.
The database request has a five-second timeout. Readiness responses are not cached
and failures return generic HTTP 503 responses without database error details.

## Schema and migration boundaries

Consult the [ERD and project references](../AGENTS.md) and
[open decisions](../docs/decisions.md) before creating application tables.
Auth/profile relationships and retrieval policy remain unresolved. The bounded
publication/chunk storage policy is described below; no passage text is stored.

The SQL files here are the repository's migration source of truth. They are not
applied automatically by application startup. If adopting the Supabase CLI,
explicitly move them into its conventional `supabase/migrations/` directory and
reconcile remote migration history. Maintain one migration source of truth.

References: [Supabase pgvector guide](https://supabase.com/docs/guides/database/extensions/pgvector)
and [database functions](https://supabase.com/docs/guides/database/functions).

## Bounded sample storage

Applied and verified in development project `ccvxbezixnmbphxnvhur` on 2026-12-07
(Denver): migration `20261208030000`, two publications, 16 Moroni chunks and 21
Uchtdorf chunks. All 37 real vectors are populated, active and 1536-dimensional.
Migration history was recorded transactionally with the exact local migration SQL.
Hosted constraint/grant/RLS tests and the read-only post-import verification passed.

[`20261208030000_sample_storage.sql`](migrations/20261208030000_sample_storage.sql)
adds exactly the saved ERD's 13 publication and 13 chunk fields, with
`extensions.vector(1536)`. The publication FK uses RESTRICT, not cascading deletion;
an indexed active-range key enforces the ERD's uniqueness rule. Independent
processing ID checks admit the existing immutable IDs 1/2 without redefining them.
No vector search index, passage text, user tables, citation tables or import RPC
is added. A future citation FK must also restrict deletion of referenced chunks.

RLS is enabled with no browser policies. PUBLIC, anon and authenticated have no
table privileges. The server-only service role has SELECT/INSERT, not UPDATE or
DELETE; this task imports through an administrative CLI login instead. No browser
or application route receives administrative credentials. Retrieval access and
production retirement/re-ingestion remain separately scoped work.

From `frontend`:

```powershell
npm run sample:store -- --check
npm run sample:store:test
# After reviewing/applying the migration to the documented development project:
npm run sample:store -- --run
```

`--check` (also the default) is offline and loads no environment file. It checks
the completed real artifact's byte fingerprint, its exact envelope/receipts,
1536 finite nonzero float32-compatible coordinates, and exact records rebuilt
from both retained sources through the existing token-checked pipeline. Pinned
original preparation fingerprints must also match. This is sample-specific, not
a general import path or cryptographic proof from OpenAI. No new embedding calls.

`sample:store:test` uses Docker to run a disposable PostgreSQL 17/pgvector container
at a pinned image digest, with no published ports or external credentials. It runs
both migrations, both SQL test scripts and the actual saved real sample import.
It verifies no-op repeats, conflict/partial-state preservation and complete rollback
when the final chunk violates its FK. The test container is removed afterward.
Retained local inputs are required; no source or vector fixture is committed.

`--run` privately loads the configured URL and requires it to match development
project `ccvxbezixnmbphxnvhur`. The installed Supabase CLI uses its existing private
login via `db query --linked --project-ref`; no password/token is read by application
code or passed as a command argument. Validated data is SQL-literal escaped with
standard-conforming strings, never interpolated as SQL syntax or shell commands.
SQL/vector payloads are placed in an OS temporary file, removed afterward, and
not logged. Raw failures are suppressed; an uncertain outcome is not retried.

The transaction serializes writers, casts expected vectors to PostgreSQL float32,
then inserts the entire batch or verifies an exact existing batch without writes.
Partial batches, changed metadata/hashes/vectors, and extra chunks belonging to
the two publications abort without overwriting, retiring or deleting old IDs.
Unrelated publications are not changed. This preserves future citation targets;
it does not settle production source-update lifecycle.

Run [`tests/sample_storage.sql`](tests/sample_storage.sql) as an administrator
after migrations to check constraints, direct browser-role denials, and RLS
defense in depth after temporary SELECT grants. All fixtures/grants roll back.
Apply each migration transactionally and record its version and exact SQL in
`supabase_migrations.schema_migrations` in that same transaction when using the
administrative SQL transport (rather than CLI push/MCP). Do not reapply existing
versions; preserve the repository as the single migration source of truth.

The bounded migration runner is `node scripts/apply-sample-storage.mjs --run`
from `frontend`. It validates the configured project and refuses existing tables,
an already-applied version, missing foundation history or a misplaced extension.
It atomically applies the repository migration and records its exact SQL/version;
do not rerun it against this already-migrated project. It uses the same private CLI
transport and sanitized diagnostics as the importer. The first shell-based wrapper
was blocked before execution; this checked, file-backed runner succeeded.

For read-only count/vector/configuration verification after import, run
[`tests/verify_sample_storage.sql`](tests/verify_sample_storage.sql). Exact metadata,
hashes and float32 vectors were also compared inside the successful import transaction.

## Bounded sample search

Migration [`20261208050000_sample_search.sql`](migrations/20261208050000_sample_search.sql)
was applied to the documented development project on 2026-12-07 after disposable
local tests. It adds `public.search_sample_chunks`, a read-only STABLE SECURITY
INVOKER function with an empty search path and EXECUTE only for service_role.
No publication/chunk fields, indexes, policies, table grants or rows changed.
Search filters active, populated, compatible vectors and allowed sources before
top-k, using exact cosine distance with stable UUID ties. Query dimensions, norm,
configuration, sources, limit and cutoff are validated by the function.

From `frontend`, `npm run sample:search:test` tests SQL behavior, role denials/RLS
and real-vector parity in a disposable local PostgreSQL/pgvector container.
`node scripts/verify-sample-search.mjs` checks hosted history/permissions/corpus
read-only. The migration runner is `node scripts/apply-sample-search.mjs --run`;
**do not rerun against the already-migrated project**. It requires existing storage
history, exactly two publications/37 chunks and an absent search function/version,
then atomically creates the function and records exact SQL in migration history.

The [question-search CLI](../frontend/src/server/retrieval/README.md#live-question-to-passage-cli)
uses the existing private CLI login, but executes searches under service_role in
read-only transactions. No CLI/admin transport is exposed through an HTTP route.
Development project, source preflight and local metadata/ranking parity are checked;
payloads are validated and temporary SQL files removed, with raw errors suppressed.
The Next.js chat API now calls the same restricted function server-side and
resolves matching rows against local hash-pinned source text; the browser never
receives a service-role key or direct table access. The function searches the
complete current development corpus (240 publications, 2,299 chunks), not just
the initial 37-row sample. The app transport requires
`SUPABASE_SERVICE_ROLE_KEY` in ignored `frontend/.env.local`; the key is not
configured in this worktree, so app-route retrieval still needs a runtime smoke
test after local setup. The search function itself was directly verified against
a retained Book of Mormon vector.

