// AI-assisted: see AI-ATTRIBUTION.md
const scriptureRoot = "https://www.churchofjesuschrist.org/study/scriptures/";
export const sourceOptions = [
  { id: "bofm", label: "Book of Mormon", url: `${scriptureRoot}bofm?lang=eng` },
  { id: "dc-testament", label: "Doctrine and Covenants", url: `${scriptureRoot}dc-testament?lang=eng` },
  { id: "pgp", label: "Pearl of Great Price", url: `${scriptureRoot}pgp?lang=eng` },
  { id: "ot", label: "Old Testament", url: `${scriptureRoot}ot?lang=eng` },
  { id: "nt", label: "New Testament", url: `${scriptureRoot}nt?lang=eng` },
  { id: "byu_speech", label: "BYU Speech · Uchtdorf 2025", url: "https://speeches.byu.edu/talks/dieter-f-uchtdorf/joyfully-receive-the-unexpected-messiah/" },
] as const;
export type SourceFilter = typeof sourceOptions[number]["id"];
export const allSourceFilters: SourceFilter[] = sourceOptions.map(option => option.id);

export function resolveSourceFilters(value: unknown) {
  // Preserve older CLI callers using the scripture category.
  if (!Array.isArray(value) || !value.length || value.length > 6 ||
      new Set(value).size !== value.length ||
      value.some(id => id !== "scripture" && !allSourceFilters.includes(id))) {
    throw new RangeError("Choose at least one valid source filter");
  }
  const selected = sourceOptions.filter(option => value.includes(option.id) ||
    (value.includes("scripture") && option.id !== "byu_speech"));
  const sourceTypes: ("scripture" | "byu_speech")[] = [];
  if (selected.some(option => option.id !== "byu_speech")) sourceTypes.push("scripture");
  if (selected.some(option => option.id === "byu_speech")) sourceTypes.push("byu_speech");
  return { sourceTypes, publicationUrls: selected.map(option => option.url) };
}
