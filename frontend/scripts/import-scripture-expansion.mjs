// AI-assisted: see AI-ATTRIBUTION.md
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { loadExpansionPreparation, embeddingBatches, readCheckpoint } from "./embed-scripture-expansion.mjs";
import { loadSampleConfiguration } from "./sample-database.mjs";
import { withImportDatabase } from "./import-database.mjs";
import { expansionImportSql } from "./expansion-import-sql.mjs";

export async function loadImportRecords() {
  const { records } = await loadExpansionPreparation();
  const vectors = new Map();
  for (const batch of embeddingBatches(records.inputs)) {
    const saved = await readCheckpoint(batch);
    if (!saved) throw new Error("Missing completed vectors; importer never generates embeddings");
    for (const entry of saved.entries) vectors.set(entry.chunkId, entry.embedding);
  }
  if (vectors.size !== records.content_chunks.length) throw new Error("Vector/record count mismatch");
  return { ...records, content_chunks: records.content_chunks.map(c => ({ ...c, embedding: vectors.get(c.id) })) };
}
export function baselineSql(ids) {
  const values = ids.map(id => `'${id}'::uuid`).join(",");
  return `select jsonb_build_object(
  'publications',(select count(*) from public.publications where id not in (${values})),
  'chunks',(select count(*) from public.content_chunks where publication_id not in (${values})),
  'publicationHash',(select md5(string_agg(md5(to_jsonb(p)::text),'' order by id)) from public.publications p where id not in (${values})),
  'chunkHash',(select md5(string_agg(md5(to_jsonb(c)::text),'' order by id)) from public.content_chunks c where publication_id not in (${values}))) as baseline;`;
}
export async function importRecords(records, query, directory = new URL("../../data/imports/standard-works-v3/", import.meta.url)) {
  const started = performance.now();
  const ids = records.publications.map(p => p.id);
  const before = (await query(`begin read only; ${baselineSql(ids)} commit;`))[0].baseline;
  await mkdir(directory, { recursive: true });
  const baselineFile = new URL("baseline.json", directory);
  try { await writeFile(baselineFile, JSON.stringify(before), { flag: "wx" }); }
  catch (error) {
    if (error.code !== "EEXIST") throw error;
    if (JSON.stringify(JSON.parse(await readFile(baselineFile, "utf8"))) !== JSON.stringify(before)) throw new Error("Existing corpus changed since import baseline");
  }
  let inserted = 0, verified = 0;
  for (const publication of records.publications) {
    const chunks = records.content_chunks.filter(c => c.publication_id === publication.id);
    for (let start = 0; start < chunks.length; start += 100) {
      const batch = chunks.slice(start, start + 100);
      const rows = await query(expansionImportSql(publication, batch));
      if (rows.length !== 1 || rows[0].result !== "verified_expansion_batch") throw new Error("Uncertain batch result; reconcile before resuming");
      inserted += Number(rows[0].inserted); verified += Number(rows[0].verified);
      if (verified % 1000 < 100 || start + 100 >= chunks.length) console.log(`Verified ${verified}/${records.content_chunks.length} (${publication.title})`);
    }
  }
  const after = (await query(`begin read only; ${baselineSql(ids)} commit;`))[0].baseline;
  if (JSON.stringify(before) !== JSON.stringify(after)) throw new Error("Existing corpus preservation check failed");
  const totals = await query(`begin read only; select p.title,count(c.id)::integer as chunks,count(c.id) filter(where c.retired_at is null and c.embedding is not null)::integer as active_vectors from public.publications p left join public.content_chunks c on c.publication_id=p.id group by p.id order by p.title; commit;`);
  const receipt = { inserted, verified, existingCorpusUnchanged: true, totals, completedAt: new Date().toISOString(), elapsedSeconds: (performance.now() - started) / 1000 };
  await writeFile(new URL(`verified-${Date.now()}.json`, directory), JSON.stringify(receipt, null, 2), { flag: "wx" });
  console.log(JSON.stringify(receipt));
  return receipt;
}
async function main() {
  const started = performance.now();
  const mode = process.argv.slice(2).join(" ");
  if (!["--check", "--run"].includes(mode)) throw new Error("Use --check or --run");
  const records = await loadImportRecords();
  console.log(JSON.stringify({ preflight: "passed", publications: records.publications.length, vectors: records.content_chunks.length,
    stage: "import-preflight", elapsedSeconds: (performance.now() - started) / 1000 }));
  if (mode === "--check") return;
  loadSampleConfiguration();
  await withImportDatabase(query => importRecords(records, query));
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main().catch(error => { console.error(error.message); process.exitCode = 1; });
