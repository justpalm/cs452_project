-- AI-assisted: see AI-ATTRIBUTION.md
-- Raise search_chunks statement_timeout to 20s for broad source selections
-- without adding HNSW index storage overhead.

alter function public.search_chunks(
  extensions.vector,
  integer,
  text[],
  integer,
  double precision,
  text[]
) set statement_timeout = '20s';
