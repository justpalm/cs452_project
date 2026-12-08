// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import type { prepareEmbeddingInputs } from "./pipeline.ts";
import { embeddingConfiguration } from "./embeddings.ts";

type Plan = Awaited<ReturnType<typeof prepareEmbeddingInputs>>;
export type SamplePlan = { name: string; plan: Plan };
type Records = { publications: Plan["records"]["publications"]; content_chunks: (Omit<Plan["records"]["content_chunks"][number], "embedding"> & { embedding: number[] })[] };

// Fingerprint of the already completed, user-authorized real run; not a signature
// from OpenAI. Prevents substituting relabeled fake/recomputed vectors in this task.
export const savedEmbeddingSha256 = "c1a51959f048010157d6626816ba122cc2d9e1adc562e3fa3a7685fea4757224";
export const preparationSha256 = [
  "b965be52a42d81ab0c6713accdf55091e73bb8e83f79da68f1913656082cda55",
  "2f89e2ffd199837db642e736eddeb2bd63c7af00c263f87ced0219fc32cfe177",
] as const;

export function checkFingerprint(bytes: Uint8Array, expected: string): void {
  if (createHash("sha256").update(bytes).digest("hex") !== expected) throw new Error("Retained artifact fingerprint mismatch");
}

function exactObject(value: unknown, keys: string[]): asserts value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      !isDeepStrictEqual(Object.keys(value).sort(), [...keys].sort())) throw new Error("Unexpected artifact fields");
}

/** Validate unknown saved data against freshly rebuilt, token-checked offline plans.
 * Passage text is used only by those plans; never added to database records.
 */
export function validateSampleArtifact(artifact: unknown, plans: SamplePlan[]): Records {
  exactObject(artifact, ["records", "run"]);
  exactObject(artifact.records, ["publications", "content_chunks"]);
  exactObject(artifact.run, ["provider", "execution", "dimensions", "completedAt", "receipts"]);
  const { records, run } = artifact;
  if (plans.length !== 2 || run.provider !== "OpenAI" || run.execution !== "remote" || run.dimensions !== 1536 ||
      typeof run.completedAt !== "string" || !Number.isFinite(Date.parse(run.completedAt)) ||
      !Array.isArray(run.receipts) || run.receipts.length !== plans.length ||
      !Array.isArray(records.publications) || !Array.isArray(records.content_chunks) ||
      records.publications.length !== 2 || records.content_chunks.length !== 37) throw new Error("Expected complete real 2-publication / 37-chunk run");
  const expectedPublications = plans.flatMap(({ plan }) => plan.records.publications);
  const expectedChunks = plans.flatMap(({ plan }) => plan.records.content_chunks);
  if (!isDeepStrictEqual(records.publications, expectedPublications)) throw new Error("Publication metadata or identity changed");
  if (expectedChunks.length !== 37 || new Set(expectedChunks.map((c) => c.id)).size !== 37) throw new Error("Invalid reference plans");
  for (const [i, { name, plan }] of plans.entries()) {
    const config = embeddingConfiguration(plan.embeddingModel);
    const receipt = run.receipts[i];
    exactObject(receipt, ["sample", "configurationId", "model", "usage", "chunks", "locallyCountedTokens"]);
    exactObject(receipt.usage, ["prompt_tokens", "total_tokens"]);
    const tokens = plan.tokenCounts.reduce((sum, n) => sum + n, 0);
    if (config.provider !== "OpenAI" || config.dimensions !== 1536 || config.encoding_format !== "float" ||
        receipt.sample !== name || receipt.configurationId !== plan.embeddingModel || receipt.model !== config.model ||
        receipt.chunks !== plan.records.content_chunks.length || receipt.locallyCountedTokens !== tokens ||
        receipt.usage.prompt_tokens !== tokens || receipt.usage.total_tokens !== tokens) throw new Error("Incompatible embedding receipt/configuration");
  }
  for (const [index, chunk] of records.content_chunks.entries()) {
    exactObject(chunk, Object.keys(expectedChunks[index]));
    if (!isDeepStrictEqual({ ...chunk, embedding: null }, expectedChunks[index])) throw new Error("Chunk identity, content hash, boundaries or configuration changed");
    const vector = chunk.embedding;
    if (!Array.isArray(vector) || vector.length !== 1536 || Array.from(vector).some((v) => typeof v !== "number" ||
        !Number.isFinite(v) || !Number.isFinite(Math.fround(v))) || !vector.some((v) => Math.fround(v) !== 0)) throw new Error("Expected nonzero 1536-dimensional finite float32 vector");
  }
  return structuredClone(records) as Records;
}

/** Safe PostgreSQL text literal, not shell escaping. No user SQL/identifiers.
 * SQL is an administrative CLI transport, not an exposed database RPC.
 */
function jsonLiteral(value: unknown): string {
  return "'" + JSON.stringify(value).replaceAll("'", "''") + "'::jsonb";
}

/** One transaction, serialized with other writers. Exact repeat is a no-op;
 * partial or conflicting prior state aborts. Never update/delete/retire rows.
 * PostgreSQL casts expected vectors to float32 before equality comparison.
 */
export function sampleImportSql(records: Records): string {
  const chunks = records.content_chunks.map((c) => ({ ...c, embedding: JSON.stringify(c.embedding) }));
  return `begin;
set local standard_conforming_strings = on;
set local lock_timeout = '10s';
set local statement_timeout = '60s';
lock table public.publications, public.content_chunks in share row exclusive mode;
create temporary table expected_publications (like public.publications including constraints) on commit drop;
create temporary table expected_chunks (like public.content_chunks including constraints) on commit drop;
insert into expected_publications select * from jsonb_populate_recordset(null::public.publications, ${jsonLiteral(records.publications)});
insert into expected_chunks select * from jsonb_populate_recordset(null::public.content_chunks, ${jsonLiteral(chunks)});
do $sample_import$
declare p integer; c integer;
begin
  select count(*) into p from public.publications t join expected_publications e using (id);
  select count(*) into c from public.content_chunks t join expected_chunks e using (id);
  if p = 0 and c = 0 then
    insert into public.publications select * from expected_publications;
    insert into public.content_chunks select * from expected_chunks;
  elsif p <> 2 or c <> 37 then
    raise exception 'Partial sample import exists; no records changed';
  end if;
  if exists (select 1 from expected_publications e join public.publications t using (id) where t is distinct from e)
    or exists (select 1 from expected_chunks e join public.content_chunks t using (id) where t is distinct from e)
    or (select count(*) from public.content_chunks where publication_id in (select id from expected_publications)) <> 37 then
    raise exception 'Sample records conflict; no records changed';
  end if;
end;
$sample_import$;
select 'verified_exact_sample' as result, 2 as publications, 37 as chunks, 1536 as dimensions;
commit;
`;
}
