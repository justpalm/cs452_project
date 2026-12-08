// AI-assisted: see AI-ATTRIBUTION.md
import { readdir, readFile, stat, mkdir, open } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { fingerprint } from "../src/server/retrieval/evaluation.mjs";
import { sampleSearchSql, questionConfiguration } from "../src/server/retrieval/question-search.ts";

function validate(artifact) {
  const { questions, result } = artifact;
  if (!Array.isArray(questions) || !questions.length || questions.length > 10 ||
      new Set(questions).size !== questions.length || questions.some((q) => typeof q !== "string" || !q.trim() || q.length > 2000) ||
      result?.configurationId !== questionConfiguration || result.execution !== "remote" ||
      result.model !== "text-embedding-3-small" || !Array.isArray(result.vectors) || result.vectors.length !== questions.length) {
    throw new Error("Incomplete/incompatible query cache; no automatic retry or overwrite");
  }
  result.vectors.forEach((v) => sampleSearchSql(v));
  return artifact;
}

/** Index completed batches by exact question, NOT the requested batch fingerprint.
 * Thus regrouping the original six never incurs a repeat paid call. Any failed
 * reservation stops the run before a provider can be invoked. */
export async function queryVectors({ questions, folder, embed, allowNew = false }) {
  if (!questions.length || questions.length > 10 || new Set(questions).size !== questions.length) throw new Error("Invalid bounded questions");
  await mkdir(folder, { recursive: true });
  const names = (await readdir(folder)).filter((n) => /^queries-[a-f0-9]{64}\.json$/.test(n)).sort();
  if (names.length > 100) throw new Error("Too many query caches");
  const known = new Map();
  const receipts = [];
  for (const name of names) {
    const file = new URL(name, folder);
    if ((await stat(file)).size > 2_000_000) throw new Error("Query cache exceeds bound");
    const artifact = validate(JSON.parse(await readFile(file, "utf8")));
    if (name !== `queries-${fingerprint({ questions: artifact.questions, configurationId: questionConfiguration })}.json`) throw new Error("Cache name mismatch");
    artifact.questions.forEach((q, i) => {
      const vector = artifact.result.vectors[i];
      if (known.has(q) && !isDeepStrictEqual(known.get(q), vector)) throw new Error("Conflicting query vectors");
      known.set(q, vector);
    });
    receipts.push({ file: name, artifactHash: fingerprint(artifact), questions: artifact.questions.length });
  }
  const missing = questions.filter((q) => !known.has(q));
  if (missing.length) {
    if (!allowNew || !embed) throw new Error("Missing question vectors; explicit --embed-new required");
    const name = `queries-${fingerprint({ questions: missing, configurationId: questionConfiguration })}.json`;
    const handle = await open(new URL(name, folder), "wx");
    try {
      const artifact = validate({ questions: missing, result: await embed(missing), completedAt: new Date().toISOString() });
      await handle.writeFile(JSON.stringify(artifact) + "\n");
      await handle.sync();
      missing.forEach((q, i) => known.set(q, artifact.result.vectors[i]));
      receipts.push({ file: name, artifactHash: fingerprint(artifact), questions: missing.length });
    } finally { await handle.close(); }
  }
  return { vectors: questions.map((q) => known.get(q)), reused: questions.length - missing.length,
    newlyEmbedded: missing.length, receipts };
}
