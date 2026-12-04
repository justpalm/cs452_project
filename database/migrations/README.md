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

