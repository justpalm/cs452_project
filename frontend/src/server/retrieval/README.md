# Retrieval

The application calls restricted `search_chunks` using the server-only Supabase
client. A question is embedded using the existing OpenAI adapter; retained question
caches can be reused. No corpus vectors are loaded into application memory.

Returned metadata is checked, then resolved against repository-root
`data/catalog.json` (or `GOSPEL_CATALOG_PATH`). The resolver finds the page by
publication/book/chapter, verifies the processing configuration, exact chunk range,
anchors and SHA-256, and adds at most one neighboring verse/paragraph within its
boundary. Runtime does not fetch websites, parse PDFs, invoke Python, or rebuild
publication IDs. Deploy the catalog with the app after ingestion.

Source filters cover indexed scriptures, BYU speeches and Church publications.
Selecting a source does not imply its whole collection is indexed. Ranking remains
the existing vector/lexical heuristic; this refactor makes no retrieval-quality
improvement claim. Citation screening separately narrows supporting ranges, then
merges overlaps/adjacency within a single source/book/chapter and remaps markers.

From `frontend`, `npm run verify:corpus` performs read-only hosted checks using a
retained vector, no paid API calls. `npm test` retains the frozen historical
retrieval/evaluation fixture checks alongside current catalog/citation tests.
The original evaluation harness is historical: its sample-shaped hosted transport
is not compatible with the work-level RPC, so its live npm entry point was removed.
Reusing its question sets for a new quality study requires adapting the transport,
not rewriting labels or claiming old scores validate the new corpus.
