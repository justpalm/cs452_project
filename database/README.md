# Database

Supabase provides the planned PostgreSQL database. Its pgvector extension will
hold embeddings alongside publication metadata and chunk references.

- [migrations/](./migrations/): reviewed, ordered schema changes.
- [seeds/](./seeds/): small, permitted development fixtures.

No migration has been applied or schema assumed by this scaffold. Consult the
[ERD and project references](../AGENTS.md) and
[open decisions](../docs/decisions.md) before writing the first migration.

If adopting the Supabase CLI, configure its migration directory to use this
location or explicitly migrate these files into the CLI's conventional
`supabase/migrations/` directory. Maintain one migration source of truth.

