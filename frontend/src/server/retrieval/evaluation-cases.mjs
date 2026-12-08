// AI-assisted: see AI-ATTRIBUTION.md
// Selected from reviewed source text BEFORE live question embeddings/rankings.
// Expected supporting unit must occur in the top three, not necessarily top one.
export const evaluationCases = Object.freeze([
  { id: "charity", question: "How does Moroni define charity as the pure love of Christ?",
    sources: ["scripture"], expected: [{ source: "scripture", unit: 47 }] },
  { id: "pray-for-charity", question: "How can I become filled with charity and become more like Jesus Christ?",
    sources: ["scripture"], expected: [{ source: "scripture", unit: 48 }] },
  { id: "joy-and-sorrow", question: "Can I experience joy while I am still experiencing sorrow?",
    sources: ["byu_speech"], expected: [{ source: "byu_speech", unit: 43 }] },
  { id: "unexpected-suffering", question: "Does suffering mean I have done something wrong or that God's promises are not real?",
    sources: ["byu_speech"], expected: [{ source: "byu_speech", unit: 34 }] },
  { id: "cross-source", question: "How can following Jesus Christ change my heart?",
    sources: ["scripture", "byu_speech"], expected: [
      { source: "scripture", unit: 48 }, { source: "byu_speech", unit: 76 },
    ] },
  { id: "out-of-scope", question: "What temperature should I use to bake sourdough bread?",
    sources: ["scripture", "byu_speech"], expected: [], unsupported: true },
]);
