// AI-assisted: see AI-ATTRIBUTION.md
// Offline demonstration only: no credentials, fetching, embeddings or writes.
import { buildByuCitation, buildScriptureUrl } from "../src/server/citations/urls.ts";

const speechUrl = "https://speeches.byu.edu/talks/dieter-f-uchtdorf/joyfully-receive-the-unexpected-messiah/";
const paragraph = "We tend to think of joy as the absence of sorrow.";

console.log(JSON.stringify({
  scripture: buildScriptureUrl({
    collection: "bofm", book: "moro", chapter: 7, startVerse: 43, endVerse: 45,
  }, 48),
  byu: buildByuCitation({
    speechUrl,
    sectionId: "h-god-s-way-is-not-our-nbsp-way",
    // Previously inspected sample paragraph, not a fresh fetch or a transcript.
    passage: { paragraphText: paragraph, pageText: paragraph },
  }),
}, null, 2));
