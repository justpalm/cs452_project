# Migrations

Place ordered SQL migrations here. Include
necessary extensions, constraints, indexes, grants, and row-level security
policies in reviewed migrations. Do not apply changes to a hosted database
merely by adding a file here.

Applied development migrations:

- [`20261204062616_enable_pgvector.sql`](20261204062616_enable_pgvector.sql):
  enables pgvector and a fixed, read-only database readiness function. The
  filename matches the version recorded by Supabase MCP.

See [database setup](../README.md) for application configuration and SQL checks.

Also applied to development on 2026-12-07 (UTC version date is December 8):

- [`20261208030000_sample_storage.sql`](20261208030000_sample_storage.sql): exact
  ERD publications/chunks, vector(1536), source/range/version checks, indexed FK,
  active-range uniqueness, RLS and no browser privileges. See the database README
  and current roadmap for verified remote application status.

- [`20261208050000_sample_search.sql`](20261208050000_sample_search.sql): applied
  after local validation on 2026-12-07, with exact SQL recorded transactionally in
  history. Adds only a STABLE SECURITY INVOKER search function with service-role
  execution, fixed dimensions/configurations, active/source filters and bounded
  cosine ranking. No table changes or row writes; browser access remains denied.

