// AI-assisted: see AI-ATTRIBUTION.md
// Historical offline fixture helper only; not a database importer.
import { readFile, stat } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { localSamples } from "../src/server/ingestion/samples.ts";
import { prepareEmbeddingInputs } from "../src/server/ingestion/pipeline.ts";
import {
  checkFingerprint,
  preparationSha256,
  savedEmbeddingSha256,
  validateSampleArtifact,
} from "../src/server/ingestion/sample-storage.ts";

const artifactUrl = new URL(
  "../../data/embeddings/sample-openai.json",
  import.meta.url,
);

export async function prepareSampleStorage() {
  // Bound before reading; no environment file, API provider or credential needed.
  if ((await stat(artifactUrl)).size > 4_000_000)
    throw new Error("Embedding artifact exceeds sample size limit");
  const bytes = await readFile(artifactUrl);
  const plans = [];
  for (const [i, [name, sample]] of Object.entries(localSamples).entries()) {
    const original = await readFile(
      new URL(`../../data/samples/${name}/chunks.json`, import.meta.url),
    );
    checkFingerprint(original, preparationSha256[i]);
    const retained = JSON.parse(original.toString("utf8"));
    const plan = await prepareEmbeddingInputs({
      ...sample,
      input: undefined,
      identity: { ...sample, createdAt: retained.publications[0].created_at },
    });
    if (!isDeepStrictEqual(plan.records, retained))
      throw new Error("Rebuilt sample differs from retained records");
    plans.push({ name, plan });
  }
  const records = validateSampleArtifact(
    JSON.parse(bytes.toString("utf8")),
    plans,
  );
  checkFingerprint(bytes, savedEmbeddingSha256);
  return records;
}
