// AI-assisted: see AI-ATTRIBUTION.md
import type { ChatCitation } from "./read-chat-response.ts";

const studyCollections: Record<string, string> = {
  bd: "Bible Dictionary",
  gs: "Guide to the Scriptures",
  jst: "Joseph Smith Translation",
  tg: "Topical Guide",
};

/** Derive display labels without changing stored citations or their verified links. */
export function citationDisplay(citation: ChatCitation) {
  const label = citation.source === "scripture" ? "Scripture" : "BYU Speech";
  if (citation.source !== "church_publication") return { ...citation, label };

  let collection = "Study Resources";
  try {
    const url = new URL(citation.url);
    const section = url.pathname.match(/^\/study\/scriptures\/([^/]+)\//)?.[1];
    if (url.protocol === "https:" &&
        ["www.churchofjesuschrist.org", "beta.churchofjesuschrist.org"].includes(url.hostname) && section) {
      if (Object.hasOwn(studyCollections, section)) collection = studyCollections[section];
    }
  } catch { /* Keep the original label when a saved URL cannot be classified. */ }

  return {
    ...citation,
    label: collection,
    title: citation.title.replace(/^Study Resources(?=\s*—|$)/, collection),
    locator: citation.locator === "Study resource passage" ? "Study Resources" : citation.locator,
  };
}
