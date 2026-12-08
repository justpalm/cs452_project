-- AI-assisted: see AI-ATTRIBUTION.md
-- Additive registry ID 3 for the official full-Book-of-Mormon preparation.
-- It preserves existing chunking ID 1 and embedding-model ID 1 behavior.
alter table public.content_chunks
  drop constraint content_chunks_parser_version_check;

alter table public.content_chunks
  add constraint content_chunks_parser_version_check
  check (parser_version in (1, 2, 3));
