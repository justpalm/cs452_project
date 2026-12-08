// AI-assisted: see AI-ATTRIBUTION.md
import { mkdir, open, readFile } from "node:fs/promises";
import { localSamples } from "../src/server/ingestion/samples.ts";
import { prepareEmbeddingInputs, embedPreparedIngestion } from "../src/server/ingestion/pipeline.ts";
import { createOpenAIEmbeddingProvider } from "../src/server/ingestion/openai-embeddings.ts";

// Separate opt-in command; never imported by tests or offline sample commands.
async function main() {
  if (process.argv.slice(2).join(" ") !== "--run") throw new Error("Use --run to explicitly request paid embeddings for the two retained samples");
  const output = new URL("../../data/embeddings/sample-openai.json", import.meta.url);
  await mkdir(new URL("../../data/embeddings/", import.meta.url), { recursive: true });
  // Reserve a new output exclusively before paid calls. Never overwrite a prior run.
  const file = await open(output, "wx");
  let requestsStarted = false;
  try {
    const plans = [];
    for (const [name, sample] of Object.entries(localSamples)) {
      const existing = JSON.parse(await readFile(new URL(`../../data/samples/${name}/chunks.json`, import.meta.url), "utf8"));
      const plan = await prepareEmbeddingInputs({ ...sample, input: undefined,
        identity: { ...sample, createdAt: existing.publications[0].created_at } });
      if (JSON.stringify(plan.records) !== JSON.stringify(existing)) throw new Error("Prepared records differ from the retained reviewed sample");
      plans.push({ name, plan });
    }
    const provider = createOpenAIEmbeddingProvider(process.env.OPENAI_API_KEY);
    const records = { publications: [], content_chunks: [] }, receipts = [];
    for (const { name, plan } of plans) {
      requestsStarted = true;
      const result = await embedPreparedIngestion(plan, provider);
      records.publications.push(...result.records.publications);
      records.content_chunks.push(...result.records.content_chunks);
      receipts.push({ sample: name, ...result.receipt });
    }
    const run = { provider: "OpenAI", execution: "remote", dimensions: 1536,
      completedAt: new Date().toISOString(), receipts };
    // Only validated complete records are written; the null-vector samples are untouched.
    await file.writeFile(JSON.stringify({ records, run }, null, 2) + "\n");
    await file.sync();
    console.log(JSON.stringify({ publications: records.publications.length, chunks: records.content_chunks.length, ...run }));
  } catch (error) {
    // Leave the empty reservation after failure to prevent accidental repeat charges.
    console.error(requestsStarted
      ? "Embedding run failed or its outcome is uncertain. No complete result was saved; reservation retained. Do not retry blindly."
      : "Embedding preflight failed before paid calls. Check source samples and local OPENAI_API_KEY configuration; reservation retained.");
    if (error instanceof Error && /^OpenAI embedding request failed \(HTTP \d{3}\); no automatic retry$/.test(error.message)) {
      console.error(error.message);
    }
    process.exitCode = 1;
  } finally {
    await file.close();
  }
}

main().catch(() => { console.error("Cannot start embedding run: output already exists or destination is unavailable. Nothing was requested."); process.exitCode = 1; });
