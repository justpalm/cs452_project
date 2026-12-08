// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { moroniSampleParser, uchtdorfSampleParser } from "./parsers/local-samples.ts";
import { scriptureChunkingStrategy } from "./scripture-chunks.ts";
import { byuChunkingStrategy } from "./byu-chunks.ts";

/** Local fixtures only, not a production identifier/re-ingestion policy. */
export const localSamples = Object.freeze({
  "moroni-7": {
    parser: moroniSampleParser, chunker: scriptureChunkingStrategy, embeddingModel: 1,
    publicationId: "3d13bb69-3442-4bba-9a3c-5c6b934a9ac1",
    chunkId: (index: number) => `9c94a3e7-4b72-4a2e-8e49-${String(index + 1).padStart(12, "0")}`,
  },
  "uchtdorf-2025-04-15": {
    parser: uchtdorfSampleParser, chunker: byuChunkingStrategy, embeddingModel: 2,
    publicationId: "c2ec16dc-c3a9-4c24-82dd-9c82ce8b0eda",
    chunkId: (index: number) => `fbf1a00c-5282-4a9e-b5f5-${String(index + 1).padStart(12, "0")}`,
  },
});
