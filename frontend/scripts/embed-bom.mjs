// AI-assisted: see AI-ATTRIBUTION.md
import { readFile, open, stat, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { embedRemote } from "../src/server/ingestion/embeddings.ts";
import { createOpenAIEmbeddingProvider } from "../src/server/ingestion/openai-embeddings.ts";

const preparationUrl = new URL("../../data/embeddings/book-of-mormon-preparation.json", import.meta.url);
const outputUrl = new URL("../../data/embeddings/book-of-mormon-openai.json", import.meta.url);
const batchSize = 100;

async function main() {
  const mode = process.argv.slice(2).join(" ");
  if (!["", "--check", "--run"].includes(mode)) throw new Error("Use --check or --run");
  if ((await stat(preparationUrl).size) > 20_000_000) throw new Error("BOM preparation exceeds size limit");
  const preparation = JSON.parse((await readFile(preparationUrl)).toString("utf8"));
  if (preparation.run?.source !== "official-church-bom" ||
      preparation.run.parserVersion !== 3 || preparation.run.chunkingVersion !== 1 ||
      preparation.run.embeddingModel !== 1 || preparation.records?.publications?.length !== 238 ||
      preparation.records?.content_chunks?.length !== 2262 ||
      preparation.inputs?.length !== 2262) throw new Error("Unexpected BOM preparation");
  const hashes = new Set(preparation.records.content_chunks.map((chunk) => chunk.content_hash));
  if (hashes.size !== 2262) throw new Error("Duplicate BOM chunk hashes or records");
  console.log("Offline BOM preflight passed: 238 publications, 2262 chunks, complete preparation.");
  if (mode !== "--run") return;

  await mkdir(new URL("../../data/embeddings/", import.meta.url), { recursive: true });
  let file;
  try { file = await open(outputUrl, "wx"); }
  catch (error) {
    if (error.code === "EEXIST") throw new Error("Completed or reserved BOM embedding artifact exists; no automatic retry");
    throw error;
  }
  try {
    delete process.env.OPENAI_API_KEY;
    process.loadEnvFile(new URL("../.env.local", import.meta.url));
    if (!process.env.OPENAI_API_KEY) throw new Error("Configure OPENAI_API_KEY locally");
    const provider = createOpenAIEmbeddingProvider(process.env.OPENAI_API_KEY);
    const vectors = new Array(preparation.inputs.length);
    let promptTokens = 0;
    for (let start = 0; start < preparation.inputs.length; start += batchSize) {
      const batch = preparation.inputs.slice(start, start + batchSize);
      const result = await embedRemote(batch.map((entry) => entry.text), 1, provider);
      for (let i = 0; i < batch.length; i++) vectors[start + i] = result.vectors[i];
      promptTokens += result.usage.prompt_tokens;
      console.log(`Embedded ${Math.min(start + batchSize, vectors.length)}/${vectors.length} BOM chunks.`);
    }
    const contentChunks = preparation.records.content_chunks.map((chunk, index) => ({
      ...chunk,
      embedding: vectors[index],
    }));
    const artifact = {
      records: { ...preparation.records, content_chunks: contentChunks },
      run: {
        provider: "OpenAI",
        execution: "remote",
        dimensions: 1536,
        completedAt: new Date().toISOString(),
        receipts: [{
          sample: "book-of-mormon",
          configurationId: 1,
          model: "text-embedding-3-small",
          usage: { prompt_tokens: promptTokens, total_tokens: promptTokens },
          chunks: contentChunks.length,
          locallyCountedTokens: promptTokens,
        }],
      },
    };
    await file.writeFile(JSON.stringify(artifact) + "\n");
    await file.sync();
    console.log(JSON.stringify({
      sha256: createHash("sha256").update(await readFile(outputUrl)).digest("hex"),
      chunks: contentChunks.length,
    }));
  } finally {
    await file.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "BOM embedding stopped");
  process.exitCode = 1;
});
