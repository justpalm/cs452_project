// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { buildScriptureUrl, type ScriptureReference } from "../citations/urls.ts";
import { chunkers } from "./registry.ts";
import type { ChunkingStrategy, SourceUnit } from "./types.ts";
import { checkSourceUnits, draftFromUnits } from "./units.ts";

export type Verse = { number: number; text: string };

export const scriptureChunkingStrategy: ChunkingStrategy = {
  version: 1, publicationType: "scripture", separator: chunkers[1].separator,
  chunk(units) {
    checkSourceUnits(units);
    const chunks = [];
    let group: SourceUnit[] = [];
    for (const unit of units) {
      if (group.length && group[0].boundary !== unit.boundary) {
        chunks.push(draftFromUnits(group, this.separator));
        group = [];
      }
      group.push(unit);
      if (group.length === chunkers[1].versesPerChunk) {
        chunks.push(draftFromUnits(group, this.separator));
        group = [];
      }
    }
    if (group.length) chunks.push(draftFromUnits(group, this.separator));
    return chunks;
  },
};

/** Complete, already-parsed chapter only. Never sort away gaps or duplicates. */
export function chunkScriptureChapter(
  reference: Omit<ScriptureReference, "startVerse" | "endVerse">,
  verses: readonly Verse[],
  expectedVerseCount: number,
) {
  // Reuse canonical book/chapter and positive-count validation even for empty input.
  buildScriptureUrl({ ...reference, startVerse: 1 }, expectedVerseCount);
  if (!Array.isArray(verses) || verses.length !== expectedVerseCount) {
    throw new RangeError("Expected a complete chapter with the supplied verse count");
  }
  verses.forEach((verse, index) => {
    if (!verse || verse.number !== index + 1 || typeof verse.text !== "string" ||
        !verse.text.trim() || verse.text !== verse.text.trim()) {
      throw new RangeError("Expected ordered, nonempty verses");
    }
  });
  // Compatibility facade: keep the original function's input/output shape.
  return scriptureChunkingStrategy.chunk(verses.map((verse) => ({ ...verse,
    boundary: `${reference.collection}/${reference.book}/${reference.chapter}`, anchor: null,
  }))).map(({ start_unit, end_unit, text }) => ({ start_unit, end_unit, text }));
}
