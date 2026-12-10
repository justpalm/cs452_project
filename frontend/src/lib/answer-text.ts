// AI-assisted: see AI-ATTRIBUTION.md
/** Citations live in the source cards, not in the answer prose (including history). */
export function removeInlineCitations(text: string): string {
  return text.replace(/[ \t]*\[citation:[^\]]*\]/g, "")
    .replace(/[ \t]*\[(?=[^\]\n]*\b\d+:\d+)[^\]\n]+\]/g, "")
    .replace(/[ \t]+([.,!?;:])/g, "$1").trim();
}
