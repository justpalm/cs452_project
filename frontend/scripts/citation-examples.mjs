// AI-assisted: see AI-ATTRIBUTION.md
// Offline demonstration only: no credentials, fetching, embeddings or writes.
import { citationService } from "../src/server/citations/service.ts";

const speechUrl = "https://speeches.byu.edu/talks/dieter-f-uchtdorf/joyfully-receive-the-unexpected-messiah/";
const paragraph = "We tend to think of joy as the absence of sorrow.";

console.log(JSON.stringify({
  scripture: citationService.build("scripture", { reference: {
    collection: "bofm", book: "moro", chapter: 7, startVerse: 43, endVerse: 45,
  }, verseCount: 48 }),
  byu: citationService.build("byu_speech", {
    speechUrl,
    sectionId: "h-god-s-way-is-not-our-nbsp-way",
    // Previously inspected sample paragraph, not a fresh fetch or a transcript.
    passage: { paragraphText: paragraph, pageText: paragraph },
  }),
}, null, 2));
