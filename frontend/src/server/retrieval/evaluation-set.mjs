// AI-assisted: see AI-ATTRIBUTION.md
import "server-only";
import { evaluationCases } from "./evaluation-cases.mjs";

const both = ["scripture", "byu_speech"];
const at = (source, unit) => ({ source, unit });
const positive = (id, question, sources, groups, rationale) => ({
  id, question, sources, split: "held-out", category: "answerable", supportGroups: groups,
  usefulSupport: groups.flat(), rationale,
});
const negative = (id, question, split, category, rationale) => ({
  id, question, sources: both, split, category, supportGroups: [], usefulSupport: [], rationale,
});
const legacyRationales = {
  charity: "Moroni 47 defines charity; preserve original strict expectation.",
  "pray-for-charity": "Moroni 48 connects earnest prayer, charity and becoming like Christ.",
  "joy-and-sorrow": "Speech 43 directly connects sorrow and joy; preserve original expectation.",
  "unexpected-suffering": "Speech 34 describes the mistaken conclusions; 31-36 supplies context. Preserve original diagnostic, not a claim that paragraph 34 alone is a full answer.",
  "cross-source": "Moroni 48 and speech 76 support transformation. Original both-source requirement is intentionally stricter than any useful passage.",
  "out-of-scope": "Entire retained corpus reviewed: no baking instructions or oven temperature.",
};

// Authored from all 48 verses and 78 retained paragraphs, not new rankings.
// No transcript excerpts. Negative means insufficient for THIS specific question,
// not that no related religious words or partial background can be found.
export const evaluationSet = {
  version: "bounded-v1-draft", review: "TODO", topK: 3,
  provenance: "Agent-authored draft labels from retained source text, 2026-12-07; student review TODO. Six legacy cases already seen; all remain development-only.",
  corpus: { publications: 2, chunks: 37,
    passageArtifactSha256: "c1a51959f048010157d6626816ba122cc2d9e1adc562e3fa3a7685fea4757224",
    preparationSha256: ["b965be52a42d81ab0c6713accdf55091e73bb8e83f79da68f1913656082cda55", "2f89e2ffd199837db642e736eddeb2bd63c7af00c263f87ced0219fc32cfe177"] },
  cases: [
    ...evaluationCases.map((c) => ({ ...c, split: "development", legacy: true,
      category: c.unsupported ? "unrelated" : "answerable",
      supportGroups: c.expected.map((e) => [e]), usefulSupport: c.expected,
      rationale: legacyRationales[c.id] })),
    negative("baptism-prayer", "What are the exact words of the baptismal prayer?", "development", "unsupported-gospel",
      "Moroni 34 mentions baptism, but neither retained source supplies its ordinance wording; checked both complete texts."),
    negative("tithing-rate", "What percentage of income should I pay as tithing?", "development", "unsupported-gospel",
      "Neither retained source teaches the tithing rate or an income calculation; checked both complete texts."),
    negative("tire-pressure", "What tire pressure in PSI does a 2024 Toyota Corolla require?", "development", "unrelated",
      "No vehicle maintenance specifications in either complete retained text."),
    negative("python-sort", "How do I sort a Python list of dictionaries by a date field?", "development", "unrelated",
      "No programming instructions in either complete retained text."),
    positive("hope-resurrection", "According to Mormon, what should our hope through Christ's Atonement and Resurrection be for?",
      ["scripture"], [[at("scripture", 41)]], "Moroni 41 identifies the object of hope."),
    positive("discern-good", "How can I recognize whether an influence is leading me toward God?",
      ["scripture"], [[at("scripture", 13), at("scripture", 16)]], "Moroni 13 or 16 gives a substantive test; either is acceptable, not both required."),
    positive("real-intent", "Does a grudging gift or a prayer without sincere intent benefit the giver?",
      ["scripture"], [[at("scripture", 6)], [at("scripture", 8), at("scripture", 9)]],
      "Moroni 6 gives the general rule; 8 or 9 illustrates the corresponding actions. Separate groups measure completeness."),
    positive("prayer-perspective", "What daily practices does Elder Uchtdorf suggest to help us see life from a higher perspective?",
      ["byu_speech"], [[at("byu_speech", 56), at("byu_speech", 58), at("byu_speech", 59)]],
      "Speech 56, 58 or 59 links prayer and scripture study with perspective and connection to God."),
    positive("sacrament-remembrance", "Why does Elder Uchtdorf value the quiet weekly opportunity to partake of the sacrament?",
      ["byu_speech"], [[at("byu_speech", 68), at("byu_speech", 69)]],
      "Speech 68 or 69 supplies reflection, covenant renewal or remembrance as a substantive reason."),
    negative("sacrament-words", "What is the complete exact wording of both sacrament prayers?", "held-out", "unsupported-gospel",
      "Speech 12 and 68-69 discuss sacrament and quote a fragment of a promise, not both complete prayers. Moroni 7 does not contain them; checked both texts."),
    negative("temple-interview", "What is the complete current list of temple recommend interview questions?", "held-out", "unsupported-gospel",
      "Neither complete source supplies an interview checklist or current policy."),
    negative("creation-days", "What was created on each of the six days of Creation, in order?", "held-out", "unsupported-gospel",
      "Speech 55 mentions creation and 37-45 discuss the Fall, but neither complete source gives the six-day sequence."),
    negative("train-fare", "How much is a one-way train ticket from Paris to Lyon tomorrow?", "held-out", "unrelated",
      "No transport schedules or fares in either retained text."),
    negative("boiling-point", "What is the boiling point of liquid nitrogen at standard atmospheric pressure?", "held-out", "unrelated",
      "No thermodynamic data in either retained text."),
  ],
};
