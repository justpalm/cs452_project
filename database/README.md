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
Auth/profile relationships, row-level security, passage storage, and embedding
configuration remain unresolved.

The SQL files here are the repository's migration source of truth. They are not
applied automatically by application startup. If adopting the Supabase CLI,
explicitly move them into its conventional `supabase/migrations/` directory and
reconcile remote migration history. Maintain one migration source of truth.

References: [Supabase pgvector guide](https://supabase.com/docs/guides/database/extensions/pgvector)
and [database functions](https://supabase.com/docs/guides/database/functions).

