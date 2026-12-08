-- AI-assisted: see AI-ATTRIBUTION.md
-- Exact PUBLICATIONS / CONTENT_CHUNKS fields from the saved ERD.
create table public.publications (
  id uuid primary key,
  title text not null check (length(btrim(title)) between 1 and 2000),
  publication_type text not null check (publication_type in ('scripture', 'byu_speech')),
  author text,
  source_url text not null check (source_url ~ '^https://' and length(source_url) <= 4096),
  fetch_url text check (fetch_url ~ '^(https://|file:///)' and length(fetch_url) <= 4096),
  language text not null check (length(btrim(language)) between 1 and 35),
  edition text,
  scripture_type text,
  scripture_book text,
  scripture_chapter_or_section integer check (scripture_chapter_or_section >= 1),
  speech_date date,
  created_at timestamptz not null check (isfinite(created_at)),
  constraint publication_source_fields check (
    (publication_type = 'scripture' and nullif(btrim(edition), '') is not null
      and nullif(btrim(scripture_type), '') is not null
      and nullif(btrim(scripture_book), '') is not null
      and scripture_chapter_or_section is not null and speech_date is null)
    or (publication_type = 'byu_speech' and edition is null and scripture_type is null
      and scripture_book is null and scripture_chapter_or_section is null
      and speech_date is not null and isfinite(speech_date))
  )
);

create table public.content_chunks (
  id uuid primary key,
  publication_id uuid not null references public.publications(id) on delete restrict,
  start_unit integer not null check (start_unit >= 1),
  end_unit integer not null check (end_unit >= start_unit),
  start_anchor text,
  end_anchor text,
  -- Nullable per ERD; the bounded importer requires populated nonzero vectors.
  embedding extensions.vector(1536),
  content_hash text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  -- Independent immutable registries; new IDs require a reviewed migration.
  parser_version integer not null check (parser_version in (1, 2)),
  chunking_version integer not null check (chunking_version in (1, 2)),
  embedding_model integer not null check (embedding_model in (1, 2)),
  created_at timestamptz not null check (isfinite(created_at)),
  retired_at timestamptz check (isfinite(retired_at) and retired_at >= created_at),
  constraint nonzero_embedding check (embedding is null or extensions.vector_norm(embedding) > 0)
);

create index content_chunks_publication_id_idx on public.content_chunks(publication_id);
create unique index content_chunks_active_range_key
  on public.content_chunks(publication_id, chunking_version, start_unit, end_unit)
  where retired_at is null;

-- Storage only. No browser reads/writes or premature retrieval policies.
alter table public.publications enable row level security;
alter table public.content_chunks enable row level security;
revoke all on public.publications, public.content_chunks from public, anon, authenticated, service_role;
grant select, insert on public.publications, public.content_chunks to service_role;
-- No update/delete grants: repeat import must never rewrite cited identities.
