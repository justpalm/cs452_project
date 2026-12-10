// AI-assisted: see AI-ATTRIBUTION.md
import { readFile, mkdir, writeFile, unlink, access } from "node:fs/promises";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { expansionRecords, requireHash, expansionPlanSha256, expansionCollectionSha256 } from "../src/server/ingestion/work-corpus.ts";
import { checkEmbeddingInputs, embedRemote } from "../src/server/ingestion/embeddings.ts";
import { createOpenAIEmbeddingProvider } from "../src/server/ingestion/openai-embeddings.ts";

const root = new URL("../../", import.meta.url);
const output = new URL("data/embeddings/standard-works-v2/", root);
const hash = (value) => createHash("sha256").update(value).digest("hex");
export function validateCheckpoint(saved, batch, configurationId) {
  const inputHash = hash(JSON.stringify(batch));
  if (saved.inputHash !== inputHash || saved.configurationId !== configurationId ||
      saved.model !== "text-embedding-3-small" || saved.execution !== "remote" ||
      !Number.isSafeInteger(saved.usage?.prompt_tokens) || saved.usage.prompt_tokens < 0 ||
      saved.usage.total_tokens !== saved.usage.prompt_tokens || saved.entries?.length !== batch.length) {
    throw new Error("Embedding checkpoint metadata mismatch");
  }
  saved.entries.forEach((entry, i) => {
    const vector = entry.embedding;
    if (entry.chunkId !== batch[i].chunkId || !Array.isArray(vector) || vector.length !== 1536 ||
        vector.some((n) => typeof n !== "number" || !Number.isFinite(n) || !Number.isFinite(Math.fround(n))) ||
        !vector.some((n) => Math.fround(n) !== 0)) throw new Error("Invalid checkpoint vector or identity");
  });
}
export async function loadExpansionPreparation() {
  const bytes = await readFile(new URL("data/preparations/standard-works-expansion-v2.json", root));
  requireHash(bytes, expansionPlanSha256);
  requireHash(await readFile(new URL("data/sources/standard-works-expansion/collection.json", root)), expansionCollectionSha256);
  const plan = JSON.parse(bytes.toString("utf8"));
  const records = expansionRecords(plan);
  if (records.inputs.length !== 12275 || records.publications.length !== 4) throw new Error("Incomplete expansion plan");
  for (const input of records.inputs) {
    if (checkEmbeddingInputs([input.text], input.configurationId)[0] !== input.tokens) throw new Error("Token count changed");
  }
  return { plan, records };
}
export function embeddingBatches(inputs) {
  return [1, 3].flatMap((configurationId) => {
    const selected = inputs.filter((input) => input.configurationId === configurationId);
    return Array.from({ length: Math.ceil(selected.length / 100) }, (_, index) => ({
      name: `${configurationId}-${String(index).padStart(4, "0")}`,
      configurationId, batch: selected.slice(index * 100, (index + 1) * 100),
    }));
  });
}
export async function readCheckpoint(item) {
  try {
    const saved = JSON.parse(await readFile(new URL(`${item.name}.json`, output), "utf8"));
    validateCheckpoint(saved, item.batch, item.configurationId);
    return saved;
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}
async function main() {
  const mode = process.argv.slice(2).join(" ");
  if (!["--check", "--run"].includes(mode)) throw new Error("Use --check or --run");
  const { records } = await loadExpansionPreparation();
  const batches = embeddingBatches(records.inputs);
  let completed = 0;
  // Check every saved artifact before any spending; an unknown paid outcome stops.
  for (const item of batches) {
    const saved = await readCheckpoint(item);
    if (saved) completed += item.batch.length;
    else {
      try { await access(new URL(`${item.name}.pending`, output)); }
      catch (error) { if (error.code === "ENOENT") continue; throw error; }
      throw new Error(`Unresolved request reservation ${item.name}; investigate before retrying`);
    }
  }
  console.log(JSON.stringify({ chunks: records.inputs.length, completed, remaining: records.inputs.length - completed, batches: batches.length }));
  if (mode === "--check" || completed === records.inputs.length) return;
  await mkdir(output, { recursive: true });
  delete process.env.OPENAI_API_KEY;
  process.loadEnvFile(new URL("../.env.local", import.meta.url));
  const provider = createOpenAIEmbeddingProvider(process.env.OPENAI_API_KEY);
  for (const item of batches) {
    if (await readCheckpoint(item)) continue;
    const pending = new URL(`${item.name}.pending`, output);
    await writeFile(pending, JSON.stringify({ inputHash: hash(JSON.stringify(item.batch)), startedAt: new Date().toISOString() }), { flag: "wx" });
    const result = await embedRemote(item.batch.map((entry) => entry.text), item.configurationId, provider);
    const saved = { inputHash: hash(JSON.stringify(item.batch)), configurationId: item.configurationId,
      execution: result.execution, model: result.model, usage: result.usage,
      entries: item.batch.map((entry, i) => ({ chunkId: entry.chunkId, embedding: result.vectors[i] })) };
    validateCheckpoint(saved, item.batch, item.configurationId);
    await writeFile(new URL(`${item.name}.json`, output), JSON.stringify(saved) + "\n", { flag: "wx" });
    await unlink(pending);
    completed += item.batch.length;
    console.log(`Saved real embeddings: ${completed}/${records.inputs.length}`);
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
