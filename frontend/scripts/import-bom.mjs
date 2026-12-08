// AI-assisted: see AI-ATTRIBUTION.md
import { readFile, stat, writeFile, mkdtemp, rm, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

const project = "ccvxbezixnmbphxnvhur";
const artifactUrl = new URL("../../data/embeddings/book-of-mormon-openai.json", import.meta.url);
const preparationUrl = new URL("../../data/embeddings/book-of-mormon-preparation.json", import.meta.url);
const versesUrl = new URL("../../data/samples/book-of-mormon/verses.json", import.meta.url);

function jsonLiteral(value) {
  return "'" + JSON.stringify(value).replaceAll("'", "''") + "'::jsonb";
}

function validateRecords() {
  const artifactBytes = readFile(artifactUrl);
  const preparationBytes = readFile(preparationUrl);
  const versesBytes = readFile(versesUrl);
  return Promise.all([artifactBytes, preparationBytes, versesBytes]).then(([artifactData, preparationData, versesData]) => {
    const artifact = JSON.parse(artifactData.toString("utf8"));
    const preparation = JSON.parse(preparationData.toString("utf8"));
    const verses = JSON.parse(versesData.toString("utf8"));
    if (verses.verses.length !== 6604 || preparation.run?.preparationSha256 !==
        createHash("sha256").update(versesData).digest("hex")) throw new Error("BOM preparation mismatch");
    if (artifact.run?.provider !== "OpenAI" || artifact.run.execution !== "remote" ||
        artifact.run.dimensions !== 1536 || artifact.records?.publications?.length !== 238 ||
        artifact.records?.content_chunks?.length !== 2262) throw new Error("Incomplete BOM embedding artifact");
    for (const chunk of artifact.records.content_chunks) {
      if (!Array.isArray(chunk.embedding) || chunk.embedding.length !== 1536 ||
          chunk.embedding.some((value) => typeof value !== "number" || !Number.isFinite(value) ||
            !Number.isFinite(Math.fround(value))) || !chunk.embedding.some((value) => Math.fround(value) !== 0)) {
        throw new Error("Invalid BOM vector");
      }
    }
    const moroni7 = artifact.records.publications.some((publication) =>
      publication.scripture_book === "moro" && publication.scripture_chapter_or_section === 7);
    if (moroni7) throw new Error("Moroni 7 must remain outside the additive BOM import");
    return artifact.records;
  });
}

function bomImportSql(records, publicationBatch) {
  const publicationIds = new Set(publicationBatch.map((publication) => publication.id));
  const chunkBatch = records.content_chunks
    .filter((chunk) => publicationIds.has(chunk.publication_id))
    .map((chunk) => ({ ...chunk, embedding: JSON.stringify(chunk.embedding) }));
  if (!chunkBatch.length) throw new Error("BOM publication batch has no chunks");
  return `begin;
set local standard_conforming_strings = on;
set local lock_timeout = '10s';
set local statement_timeout = '180s';
lock table public.publications, public.content_chunks in share row exclusive mode;
create temporary table expected_bom_publications (like public.publications including constraints) on commit drop;
create temporary table expected_bom_chunks (like public.content_chunks including constraints) on commit drop;
insert into expected_bom_publications select * from jsonb_populate_recordset(null::public.publications, ${jsonLiteral(publicationBatch)});
insert into expected_bom_chunks select * from jsonb_populate_recordset(null::public.content_chunks, ${jsonLiteral(chunkBatch)});
do $bom_import$
declare p integer; c integer;
begin
  select count(*) into p from public.publications t join expected_bom_publications e using (id);
  select count(*) into c from public.content_chunks t join expected_bom_chunks e using (id);
  if p = 0 and c = 0 then
    insert into public.publications select * from expected_bom_publications;
    insert into public.content_chunks select * from expected_bom_chunks;
  elsif p <> ${publicationBatch.length} or c <> ${chunkBatch.length} then
    raise exception 'Partial BOM import exists; no records changed';
  end if;
  if exists (select 1 from expected_bom_publications e join public.publications t using (id) where t is distinct from e)
    or exists (select 1 from expected_bom_chunks e join public.content_chunks t using (id) where t is distinct from e)
    or (select count(*) from public.content_chunks where publication_id in (select id from expected_bom_publications)) <> ${chunkBatch.length} then
    raise exception 'BOM records conflict; no records changed';
  end if;
end;
$bom_import$;
select 'verified_exact_bom_batch' as result,
  ${publicationBatch.length} as publications,
  ${chunkBatch.length} as chunks;
commit;
`;
}

async function main() {
  const args = process.argv.slice(2);
  const mode = args.find((argument) => argument === "--check" || argument === "--run") ?? "";
  const startArgument = args.find((argument) => argument.startsWith("--start-index="));
  if (args.some((argument) => argument !== mode && argument !== startArgument) ||
      args.filter((argument) => argument === "--check" || argument === "--run").length > 1) {
    throw new Error("Use --check or --run, optionally with --start-index=<publication-index>");
  }
  const startIndex = startArgument ? Number(startArgument.slice("--start-index=".length)) : 0;
  if (!Number.isSafeInteger(startIndex) || startIndex < 0 || startIndex > 238) {
    throw new Error("BOM start index must be an integer from 0 through 238");
  }
  if ((await stat(artifactUrl)).size > 80_000_000) throw new Error("BOM embedding artifact exceeds size limit");
  const records = await validateRecords();
  console.log("Offline BOM import preflight passed: 238 publications, 2262 real vectors.");
  if (mode !== "--run") return;
  process.loadEnvFile(new URL("../.env.local", import.meta.url));
  const configured = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (configured.origin !== `https://${project}.supabase.co`) throw new Error("Configured Supabase project mismatch");
  const directory = await mkdtemp(join(tmpdir(), "gospel-bom-import-"));
  try {
    const sqlPath = join(directory, "bom.sql");
    const cwd = fileURLToPath(new URL("../../", import.meta.url));
    const batchSize = 2;
    let importedPublications = 0;
    let importedChunks = 0;
    for (let start = startIndex; start < records.publications.length; start += batchSize) {
      const publicationBatch = records.publications.slice(start, start + batchSize);
      await writeFile(sqlPath, bomImportSql(records, publicationBatch), { mode: 0o600 });
      let output;
      if (process.platform === "win32") {
        output = execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command",
          "& supabase db query --linked --project-ref ccvxbezixnmbphxnvhur --output json --file $env:GOSPEL_BOM_SQL; exit $LASTEXITCODE"],
        { cwd, env: { ...process.env, GOSPEL_BOM_SQL: sqlPath }, encoding: "utf8", timeout: 300000,
          maxBuffer: 50_000_000, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
      } else {
        const args = ["db", "query", "--linked", "--project-ref", project, "--output", "json", "--file", sqlPath];
        output = execFileSync("supabase", args, { cwd, encoding: "utf8", timeout: 300000,
          maxBuffer: 50_000_000, stdio: ["ignore", "pipe", "pipe"] });
      }
      const result = JSON.parse(output);
      if (result.rows?.length !== 1 || result.rows[0].result !== "verified_exact_bom_batch") {
        throw new Error("BOM batch import verification missing");
      }
      importedPublications += Number(result.rows[0].publications);
      importedChunks += Number(result.rows[0].chunks);
      console.log(`Verified BOM batch ${Math.floor((start - startIndex) / batchSize) + 1}: ${result.rows[0].publications} publications, ${result.rows[0].chunks} chunks.`);
    }
    console.log(JSON.stringify({ result: "verified_exact_bom", publications: importedPublications,
      chunks: importedChunks, startIndex }));
  } finally {
    await rm(join(directory, "bom.sql"), { force: true });
    await rmdir(directory);
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : "BOM import failed or outcome uncertain. No automatic retry.");
    process.exitCode = 1;
  });
}
