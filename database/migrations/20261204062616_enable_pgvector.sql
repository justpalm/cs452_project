-- AI-assisted: see AI-ATTRIBUTION.md
create extension if not exists vector with schema extensions;

-- A fixed, read-only probe for application readiness. No user data or arguments.
create function public.database_health()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select pg_catalog.jsonb_build_object(
    'identical_cosine_distance',
    '[1,0,0]'::extensions.vector operator(extensions.<=>) '[1,0,0]'::extensions.vector,
    'orthogonal_cosine_distance',
    '[1,0,0]'::extensions.vector operator(extensions.<=>) '[0,1,0]'::extensions.vector,
    'opposite_cosine_distance',
    '[1,0,0]'::extensions.vector operator(extensions.<=>) '[-1,0,0]'::extensions.vector,
    'euclidean_distance',
    '[0,0,0]'::extensions.vector operator(extensions.<->) '[3,4,0]'::extensions.vector
  );
$$;

revoke execute on function public.database_health() from public;
grant execute on function public.database_health() to anon, authenticated;
