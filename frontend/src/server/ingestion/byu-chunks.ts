// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { chunkers } from "./registry.ts";
import type { ChunkDraft, ChunkingStrategy, SourceUnit } from "./types.ts";
import { checkSourceUnits, draftFromUnits } from "./units.ts";

export type SpeechParagraph = { number: number; text: string; section_anchor: string };

export const byuChunkingStrategy: ChunkingStrategy = {
  version: 2, publicationType: "byu_speech", separator: chunkers[2].separator,
  chunk(units) {
    checkSourceUnits(units);
    const chunks: ChunkDraft[] = [];
    let group: SourceUnit[] = [];
    let characters = 0;
    const flush = () => {
      if (group.length) chunks.push(draftFromUnits(group, this.separator));
      group = [];
      characters = 0;
    };
    for (const unit of units) {
      if (group.length && group[0].boundary !== unit.boundary) flush();
      characters += Array.from(unit.text).length + (group.length ? Array.from(this.separator).length : 0);
      group.push(unit);
      if (characters >= chunkers[2].targetCharacters) flush();
    }
    flush();
    return chunks;
  },
};

/** Paragraph numbering is local to the complete speech, never an invented HTML id. */
export function chunkByuSpeech(paragraphs: readonly SpeechParagraph[]) {
  if (!Array.isArray(paragraphs) || !paragraphs.length) throw new RangeError("Expected speech paragraphs");
  const seen = new Set<string>();
  let previous: string | undefined;
  paragraphs.forEach((paragraph, index) => {
    if (!paragraph || paragraph.number !== index + 1 || typeof paragraph.text !== "string" ||
        !paragraph.text.trim() || paragraph.text !== paragraph.text.trim() ||
        typeof paragraph.section_anchor !== "string" || !/^[A-Za-z][A-Za-z0-9_.:-]*$/.test(paragraph.section_anchor)) {
      throw new RangeError("Expected consecutive nonempty paragraphs with verified section anchors");
    }
    if (paragraph.section_anchor !== previous) {
      if (seen.has(paragraph.section_anchor)) throw new RangeError("Section must not reappear later in speech");
      seen.add(paragraph.section_anchor);
      previous = paragraph.section_anchor;
    }
  });
  return byuChunkingStrategy.chunk(paragraphs.map((paragraph) => ({
    number: paragraph.number, text: paragraph.text,
    boundary: paragraph.section_anchor, anchor: paragraph.section_anchor,
  }))).map((draft) => ({ ...draft, start_anchor: draft.start_anchor!, end_anchor: draft.end_anchor! }));
}
