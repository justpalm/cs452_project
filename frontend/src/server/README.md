# Server modules

Next.js route handlers in `src/app/api/` call these modules. Keep request parsing
in the route and processing logic here. Put `import "server-only"` at the top of
implementation modules to prevent accidental imports into browser components.

- `db/`: Supabase database access.
- `ingestion/`: source adapters, chunking, and embedding jobs.
- `retrieval/`: semantic/keyword search, ranking, and passage resolution.
- `generation/`: model context, grounded answers, and citation handling.

These boundaries replace the previously proposed standalone backend service.
Ingestion can later run as a separate command or job using the same modules.
Do not perform bulk ingestion inside an interactive chat request.

