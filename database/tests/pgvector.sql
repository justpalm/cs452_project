-- AI-assisted: see AI-ATTRIBUTION.md
-- Run after migrations with the SQL editor or psql. No persistent test data.
begin;
set local role anon;

do $$
declare
  result jsonb := public.database_health();
  ranked_labels text[];
begin
  if abs((result->>'identical_cosine_distance')::double precision) > 0.000001
    or abs((result->>'orthogonal_cosine_distance')::double precision - 1) > 0.000001
    or abs((result->>'opposite_cosine_distance')::double precision - 2) > 0.000001
    or abs((result->>'euclidean_distance')::double precision - 5) > 0.000001
    or result is null
    or not (result ?& array['identical_cosine_distance', 'orthogonal_cosine_distance',
      'opposite_cosine_distance', 'euclidean_distance']) then
    raise exception 'Unexpected pgvector distance results: %', result;
  end if;

  select array_agg(label order by embedding operator(extensions.<=>) '[1,0,0]'::extensions.vector)
  into ranked_labels
  from (values
    ('opposite', '[-1,0,0]'::extensions.vector),
    ('orthogonal', '[0,1,0]'::extensions.vector),
    ('near', '[1,1,0]'::extensions.vector),
    ('identical', '[1,0,0]'::extensions.vector)
  ) as fixtures(label, embedding);

  if ranked_labels is distinct from array['identical', 'near', 'orthogonal', 'opposite'] then
    raise exception 'Unexpected nearest-neighbor order: %', ranked_labels;
  end if;
end;
$$;

rollback;
