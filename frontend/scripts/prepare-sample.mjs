// AI-assisted: see AI-ATTRIBUTION.md
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { localSamples } from "../src/server/ingestion/samples.ts";
import { prepareIngestion } from "../src/server/ingestion/pipeline.ts";

/** Thin CLI/file-I/O boundary. The coordinator owns parsing, grouping and record creation. */
export async function prepareLocalSample(name) {
  if (!Object.hasOwn(localSamples, name)) throw new RangeError("Unknown local sample");
  const sample = localSamples[name];
  const output = new URL(`../../data/samples/${name}/chunks.json`, import.meta.url);
  const previous = existsSync(output) ? JSON.parse(readFileSync(output, "utf8")) : null;
  const result = await prepareIngestion({
    parser: sample.parser, input: undefined, chunker: sample.chunker, embeddingModel: sample.embeddingModel,
    identity: { publicationId: sample.publicationId, chunkId: sample.chunkId,
      createdAt: previous?.publications?.[0]?.created_at ?? new Date().toISOString() },
  });
  // Reached only after all parsing, strategy and record checks succeeded.
  writeFileSync(output, JSON.stringify(result, null, 2) + "\n");
  console.log(JSON.stringify({ publications: result.publications.length,
    content_chunks: result.content_chunks.length, embeddings_generated: false }));
}
