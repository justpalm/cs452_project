// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { SourceParser } from "../types.ts";
import type { Verse } from "../scripture-chunks.ts";
import type { SpeechParagraph } from "../byu-chunks.ts";
import { citationService } from "../../citations/service.ts";

const run = promisify(execFile);
const frontend = new URL("../../../../", import.meta.url);

async function parseWithPython(script: string, output: string): Promise<unknown> {
  // Fixed local adapters only, no shell, --fetch, environment reads or network option.
  await run("python", [fileURLToPath(new URL(`scripts/${script}`, frontend))], {
    cwd: fileURLToPath(frontend), maxBuffer: 1024 * 1024,
  });
  return JSON.parse(await readFile(new URL(`../data/samples/${output}`, frontend), "utf8"));
}

export const moroniSampleParser: SourceParser = {
  version: 1,
  async parse() {
    const verses = await parseWithPython("extract-moroni-sample.py", "moroni-7/verses.json") as Verse[];
    if (!Array.isArray(verses) || verses.length !== 48) throw new RangeError("Expected all 48 Moroni 7 verses");
    const chapter = new URL(citationService.build("scripture", {
      reference: { collection: "bofm", book: "moro", chapter: 7, startVerse: 1 }, verseCount: 48,
    }));
    chapter.searchParams.delete("id");
    chapter.hash = "";
    // Retained fixture identity is provenance, not the current checkout path.
    // Extraction above still reads the PDF in this checkout.
    const retained = JSON.parse(await readFile(new URL("../data/samples/moroni-7/chunks.json", frontend), "utf8"));
    return {
      publication: {
        title: "Moroni 7", publication_type: "scripture", author: null,
        source_url: chapter.href,
        fetch_url: retained.publications[0].fetch_url,
        language: "eng", edition: "English Triple Combination, printed 6/2013",
        scripture_type: "bofm", scripture_book: "moro", scripture_chapter_or_section: 7, speech_date: null,
      },
      expectedUnitCount: 48,
      units: verses.map((verse) => ({ number: verse.number, text: verse.text, boundary: "bofm/moro/7", anchor: null })),
    };
  },
};

export const uchtdorfSampleParser: SourceParser = {
  version: 2,
  async parse() {
    const paragraphs = await parseWithPython("extract-uchtdorf-sample.py", "uchtdorf-2025-04-15/paragraphs.json") as SpeechParagraph[];
    if (!Array.isArray(paragraphs) || paragraphs.length !== 78 ||
        new Set(paragraphs.map((p) => p.section_anchor)).size !== 7) {
      throw new RangeError("Expected all 78 paragraphs and seven sections");
    }
    const citation = citationService.build("byu_speech", {
      speechUrl: "https://speeches.byu.edu/talks/dieter-f-uchtdorf/joyfully-receive-the-unexpected-messiah/",
    });
    return {
      publication: {
        title: "Joyfully Receive the Unexpected Messiah", publication_type: "byu_speech",
        author: "Dieter F. Uchtdorf", source_url: citation.speechUrl, fetch_url: null,
        language: "eng", edition: null, scripture_type: null, scripture_book: null,
        scripture_chapter_or_section: null, speech_date: "2025-04-15",
      },
      expectedUnitCount: 78,
      units: paragraphs.map((paragraph) => ({ number: paragraph.number, text: paragraph.text,
        boundary: paragraph.section_anchor, anchor: paragraph.section_anchor })),
    };
  },
};
