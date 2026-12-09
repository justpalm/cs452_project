// AI-assisted: see AI-ATTRIBUTION.md
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { planScriptureExpansion } from "../src/server/ingestion/scripture-expansion.ts";

const root = new URL("../../", import.meta.url);
const folder = new URL("data/sources/standard-works-expansion/", root);
// Preserve the original preparation as provenance; policy changes get new files.
const output = new URL("data/preparations/standard-works-expansion-v2.json", root);

async function main() {
  if (process.argv.length > 2) throw new Error("Offline preparation takes no arguments or credentials");
  // Revalidate the exact TOC inventory, cached HTML receipts and entire extraction offline.
  const checked = spawnSync("python", ["-B", fileURLToPath(new URL("collect-scriptures.py", import.meta.url))],
    { cwd: fileURLToPath(root), stdio: "inherit" });
  if (checked.error || checked.status !== 0) throw new Error("Offline source validation failed");
  const bytes = await readFile(new URL("collection.json", folder));
  const manifest = JSON.parse(await readFile(new URL("manifest.json", folder), "utf8"));
  const collection = JSON.parse(bytes.toString("utf8"));
  if (collection.pages.length !== 1348 || JSON.stringify(collection.pages.map(({ path, unitKind }) => ({ path, unitKind }))) !== JSON.stringify(manifest)) {
    throw new Error("Collection does not match the frozen 1348-page manifest");
  }
  const plan = { sourceCollectionSha256: createHash("sha256").update(bytes).digest("hex"),
    ...planScriptureExpansion(collection) };
  const serialized = JSON.stringify(plan, null, 2) + "\n";
  await mkdir(new URL("data/preparations/", root), { recursive: true });
  try {
    await writeFile(output, serialized, { flag: "wx" });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    if (await readFile(output, "utf8") !== serialized) throw new Error("Refusing to overwrite a different preparation");
  }
  console.log(JSON.stringify({ status: plan.status, summary: plan.summary,
    totalChunks: plan.summary.reduce((n, s) => n + s.chunks, 0),
    totalTokens: plan.summary.reduce((n, s) => n + s.tokens, 0),
    maxChunkTokens: Math.max(...plan.pages.flatMap((p) => p.chunks.map((c) => c.tokens))) }, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Offline preparation failed");
  process.exitCode = 1;
});
