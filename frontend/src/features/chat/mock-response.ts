// AI-assisted: see AI-ATTRIBUTION.md
// UI fixtures only: no passage fetching, retrieval, or model calls.
export const sourceOptions = [
  { id: "scripture", label: "Scriptures", detail: "Standard Works" },
  { id: "byu_speech", label: "BYU Speeches", detail: "Devotionals & addresses" },
] as const;
export type SourceType = (typeof sourceOptions)[number]["id"];
const references = [
  {
    type: "scripture" as const,
    title: "Alma 32:27",
    locator: "Book of Mormon · Verse 27",
    note: "Alma invites a willingness to experiment with faith, beginning with a desire to believe.",
    url: "https://www.churchofjesuschrist.org/study/scriptures/bofm/alma/32?lang=eng&id=p27#p27",
  },
  {
    type: "byu_speech" as const,
    title: "Cast Not Away Therefore Your Confidence",
    locator: "Jeffrey R. Holland · March 2, 1999 · Full speech",
    note: "Holland encourages listeners to hold to their spiritual confidence through opposition.",
    url: "https://speeches.byu.edu/talks/jeffrey-r-holland/cast-not-away-therefore-your-confidence/",
  },
];
export const exampleQuestion = "How can I strengthen my faith when I feel uncertain?";
export function createMockResponse(selected: readonly SourceType[]) {
  const sources = references.filter((reference) => selected.includes(reference.type));
  return { summary: sources.map((source) => source.note).join(" "), sources };
}
