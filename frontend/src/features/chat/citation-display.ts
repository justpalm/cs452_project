// AI-assisted: see AI-ATTRIBUTION.md
import type { ChatCitation } from "./read-chat-response.ts";

const studyCollections: Record<string, string> = {
  bd: "Bible Dictionary",
  gs: "Guide to the Scriptures",
  jst: "Joseph Smith Translation",
  tg: "Topical Guide",
};

/** Entry/chapter identity, independent of paragraph anchors or verse selection. */
export function citationSourceKey(citation: ChatCitation): string {
  try {
    const url = new URL(citation.url);
    url.hash = "";
    if (["www.churchofjesuschrist.org", "beta.churchofjesuschrist.org"].includes(url.hostname)) {
      url.hostname = "www.churchofjesuschrist.org";
      url.searchParams.delete("id");
    }
    url.searchParams.sort();
    return `${citation.source}:${url}`;
  } catch {
    return `${citation.source}:${citation.url}`;
  }
}

export function groupCitationSources(citations: readonly ChatCitation[]) {
  const groups = new Map<string, ReturnType<typeof citationDisplay> & {
    key: string; passages: ChatCitation[];
  }>();
  for (const citation of citations) {
    const key = citationSourceKey(citation);
    const group = groups.get(key);
    if (!group) groups.set(key, { ...citationDisplay(citation), key, passages: [citation] });
    else if (!group.passages.some(p => p.url === citation.url && p.locator === citation.locator)) {
      group.passages.push(citation);
    }
  }
  return [...groups.values()];
}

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
