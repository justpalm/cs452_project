# Architecture decisions

## Accepted: one repository and one Next.js application

The user selected Next.js with TypeScript, Supabase, Tailwind CSS, shadcn/ui,
Vercel AI SDK, and PostgreSQL with pgvector on 2026-12-03.

The application lives in `frontend/` to preserve the proposed repository layout.
Although the folder is named frontend, Next.js also hosts its server routes and
application logic. Use `src/server/` for backend modules instead of introducing
a separate Python service. This gives the project one language, dependency
lockfile, and application process.

## Accepted: separate the three processing responsibilities

- Ingestion imports permitted materials, resolves source-specific structures,
  splits content, and creates embeddings.
- Retrieval searches and ranks chunks, then resolves references to passage text.
- Generation builds model context and produces answers with verified citations.

Keep these independently testable. Source-specific ingestion adapters can be
introduced as sources are implemented; the scaffold does not presume a common
HTML structure or implement scraping.

## ERD review

All 12 canvas items, including the six entities and accompanying design notes,
were read on 2026-12-03. The ERD describes:

- Users owning conversations, which contain messages.
- Publications containing content chunks with references and embeddings.
- Citations connecting messages to chunks with an explicit citation order.

The ERD identifies itself as a preliminary class-project schema. Proposed
constraints and indexes in its notes have not been applied as migrations.
Balanced mode (summary and citations) is the first workflow. Multiple modes and
advanced follow-up behavior can be implemented later.

## Unresolved before database and ingestion implementation

- Whether user profiles reference Supabase Auth users, and the corresponding
  row-level security policies for conversations, messages, and citations.
- Whether conversations save automatically or only at a user's request.
- Which permitted source dataset to ingest first.
- How to obtain passage text at runtime when chunks store references rather
  than text; how full-text search will obtain its searchable representation.
- Embedding provider, model, dimensions, distance metric, and index strategy.
- Stable chunk identifiers, the role of `chunk_index`, and re-ingestion behavior.
- Exact conversation-mode values and whether every mode is needed for the MVP.

Choose embedding dimensions before creating vector-column migrations. Resolve
passage access before implementing generation. Do not infer that a saved URL
alone gives the LLM the passage's contents.

