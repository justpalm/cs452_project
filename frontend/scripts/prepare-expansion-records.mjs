// AI-assisted: see AI-ATTRIBUTION.md
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { loadExpansionPreparation } from "./embed-scripture-expansion.mjs";
import { expansionPlanSha256 } from "../src/server/ingestion/work-corpus.ts";
const { records } = await loadExpansionPreparation();
const saved = JSON.stringify({ sourcePlanSha256: expansionPlanSha256,
  records: { publications: records.publications, content_chunks: records.content_chunks } }, null, 2) + "\n";
const output = new URL("../../data/preparations/standard-works-records-v2.json", import.meta.url);
try { await writeFile(output, saved, { flag: "wx" }); }
catch (error) {
  if (error.code !== "EEXIST") throw error;
  if (await readFile(output, "utf8") !== saved) throw new Error("Refusing to overwrite different records");
}
console.log(JSON.stringify({ publications: records.publications.map(p => ({ id: p.id, title: p.title,
  chunks: records.content_chunks.filter(c => c.publication_id === p.id).length })),
  sha256: createHash("sha256").update(saved).digest("hex"), imported: false }));
