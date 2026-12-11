// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import { sourceOptions, type SourceFilter } from "../../lib/source-filters.ts";

export type TutorialStepId =
  | "welcome"
  | "select"
  | "ask"
  | "verify"
  | "expand"
  | "try";

export type TutorialDemoCitation = {
  label: string;
  title: string;
  locator: string;
  excerpt: string;
};

export type TutorialStep = {
  id: TutorialStepId;
  title: string;
  headline: string;
  body: string;
  takeaway: string;
  selectedSources: SourceFilter[];
  prompt?: string;
  demoAnswer?: string;
  demoCitation?: TutorialDemoCitation;
  pairedReferences?: string[];
};

export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  {
    id: "welcome",
    title: "Welcome",
    headline: "Explore gospel questions through the sources you choose.",
    body: "Find relevant teachings, ask follow-up questions, and read the original references.",
    takeaway: "Start focused, then expand as new questions arise.",
    selectedSources: [],
  },
  {
    id: "select",
    title: "Choose where to search",
    headline: "Start with a collection.",
    body: "Your selected sources determine where the app searches.",
    takeaway: "Select only the works you want to explore first.",
    selectedSources: ["bofm"],
  },
  {
    id: "ask",
    title: "Ask a focused question",
    headline: "Give your question a clear topic.",
    body: "You don't need to know a verse—start with a topic and something you want to understand.",
    takeaway: "Specific questions yield clearer passages to study.",
    selectedSources: ["bofm"],
    prompt: "What does the Book of Mormon teach about why baptism is important?",
  },
  {
    id: "verify",
    title: "Explore the references",
    headline: "Read the teaching in context.",
    body: "Follow references to examine the original source yourself.",
    takeaway: "Use the response as a guide, then open the cited passage.",
    selectedSources: ["bofm"],
    prompt: "What does the Book of Mormon teach about why baptism is important?",
    demoAnswer:
      "Nephi teaches that even the Savior was baptized to fulfill all righteousness, showing obedience to the Father and marking the gate to the covenant path.",
    demoCitation: {
      label: "1 / Scripture",
      title: "2 Nephi 31",
      locator: "2 Nephi 31:5–7",
      excerpt:
        "\"And now, if the Lamb of God, he being holy, should have need to be baptized by water, to fulfil all righteousness, O then, how much more need have we, being unholy, to be baptized, yea, even by water!\"",
    },
  },
  {
    id: "expand",
    title: "Expand your study",
    headline: "Compare across collections.",
    body: "Add another source when you want to explore a connection.",
    takeaway: "Broaden sources intentionally instead of searching everything at once.",
    selectedSources: ["bofm", "nt"],
    prompt: "What does the New Testament add about baptism?",
    pairedReferences: ["2 Nephi 31:5–7", "Matthew 3:13–17"],
  },
  {
    id: "try",
    title: "Make it your own",
    headline: "Choose your sources. Ask your question. Keep exploring.",
    body: "You can replay this walkthrough anytime from Help.",
    takeaway: "Try switching to BYU Speeches for a modern talk on faith.",
    selectedSources: ["byu_speech"],
    prompt: "Find teachings about maintaining faith when life doesn't go as expected.",
  },
] as const;

export const TUTORIAL_SOURCE_OPTIONS = sourceOptions;
