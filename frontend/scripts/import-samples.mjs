// AI-assisted: see AI-ATTRIBUTION.md
import { readFile, stat, writeFile, mkdtemp, rm, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { isDeepStrictEqual } from "node:util";
import { localSamples } from "../src/server/ingestion/samples.ts";
import { prepareEmbeddingInputs } from "../src/server/ingestion/pipeline.ts";
import { checkFingerprint, preparationSha256, savedEmbeddingSha256, validateSampleArtifact, sampleImportSql } from "../src/server/ingestion/sample-storage.ts";

const project = "ccvxbezixnmbphxnvhur";
const artifactUrl = new URL("../../data/embeddings/sample-openai.json", import.meta.url);

export async function prepareSampleStorage() {
  // Bound before reading; no environment file, API provider or credential needed.
  if ((await stat(artifactUrl)).size > 4_000_000) throw new Error("Embedding artifact exceeds sample size limit");
  const bytes = await readFile(artifactUrl);
  const plans = [];
  for (const [i, [name, sample]] of Object.entries(localSamples).entries()) {
    const original = await readFile(new URL(`../../data/samples/${name}/chunks.json`, import.meta.url));
    checkFingerprint(original, preparationSha256[i]);
    const retained = JSON.parse(original.toString("utf8"));
    const plan = await prepareEmbeddingInputs({ ...sample, input: undefined,
      identity: { ...sample, createdAt: retained.publications[0].created_at } });
    if (!isDeepStrictEqual(plan.records, retained)) throw new Error("Rebuilt sample differs from retained records");
    plans.push({ name, plan });
  }
  const records = validateSampleArtifact(JSON.parse(bytes.toString("utf8")), plans);
  checkFingerprint(bytes, savedEmbeddingSha256);
  return records;
}

async function main() {
  const mode = process.argv.slice(2).join(" ");
  if (!["", "--check", "--run"].includes(mode)) throw new Error("Use --check (offline) or --run (configured development project)");
  const records = await prepareSampleStorage();
  console.log("Offline preflight passed: 2 publications, 37 real vectors, exact source hashes/identities/configurations, 1536 finite dimensions.");
  if (mode !== "--run") return;
  // Deliberately load runtime configuration only for explicit database execution.
  process.loadEnvFile(new URL("../.env.local", import.meta.url));
  const configured = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (configured.origin !== `https://${project}.supabase.co`) throw new Error("Configured Supabase project does not match documented target");
  const directory = await mkdtemp(join(tmpdir(), "gospel-sample-import-"));
  try {
    const sqlPath = join(directory, "sample.sql");
    await writeFile(sqlPath, sampleImportSql(records), { mode: 0o600 });
    // CLI uses its existing private login; no management token/database password
    // is read by this application or included in arguments, logs or generated SQL.
    let output;
    const args = ["db", "query", "--linked", "--project-ref", project, "--output", "json", "--file", sqlPath];
    const cwd = fileURLToPath(new URL("../../", import.meta.url));
    if (process.platform === "win32") {
      output = execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command",
        "& supabase db query --linked --project-ref ccvxbezixnmbphxnvhur --output json --file $env:GOSPEL_SAMPLE_SQL; exit $LASTEXITCODE"],
      { cwd, env: { ...process.env, GOSPEL_SAMPLE_SQL: sqlPath }, encoding: "utf8", timeout: 90_000, maxBuffer: 2_000_000, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    } else {
      output = execFileSync("supabase", args, { cwd, encoding: "utf8", timeout: 90_000, maxBuffer: 2_000_000, stdio: ["ignore", "pipe", "pipe"] });
    }
    const result = JSON.parse(output);
    if (result.rows?.length !== 1 || result.rows[0].result !== "verified_exact_sample") throw new Error("Import verification response missing");
    console.log(JSON.stringify({ project, ...result.rows[0] }));
  } finally {
    // Remove only our named file and then its now-empty mkdtemp directory.
    await rm(join(directory, "sample.sql"), { force: true });
    await rmdir(directory);
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) main().catch(() => {
  console.error("Sample import failed or outcome uncertain. No automatic retry. Inspect database state before retrying; raw SQL/provider/credential errors are suppressed.");
  process.exitCode = 1;
});
