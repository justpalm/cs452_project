// AI-assisted: see AI-ATTRIBUTION.md
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { planScriptureExpansion } from "./scripture-expansion.ts";

function fixture(path = "ot/gen/1", kind = "verse") {
  return { format: "scripture-collection-v1", pages: [{ path, unitKind: kind, title: "Test source",
    sourceUrl: `https://www.churchofjesuschrist.org/study/scriptures/${path}?lang=eng`,
    htmlSha256: "a".repeat(64), supplements: [],
    units: Array.from({ length: 7 }, (_, i) => ({ number: i + 1, text: `Whole unit ${i + 1}.`, anchor: `p${i + 1}`, boundary: path })) }] };
}

test("whole verses use established grouping, exact text/hashes and short final group", () => {
  const plan = planScriptureExpansion(fixture());
  const chunks = plan.pages[0].chunks;
  assert.deepEqual(chunks.map((c) => [c.start_unit, c.end_unit]), [[1, 3], [4, 6], [7, 7]]);
  assert.equal(chunks[0].text, "Whole unit 1.\n\nWhole unit 2.\n\nWhole unit 3.");
  assert.equal(chunks[0].contentHash, createHash("sha256").update(chunks[0].text).digest("hex"));
  assert.equal(plan.status, "offline-plan-not-database-records");
  assert.ok(chunks.every((c) => c.tokens > 0 && !("embedding" in c)));
});

test("declaration paragraph groups retain real anchors and section bounds", () => {
  const source = fixture("dc-testament/od/1", "paragraph");
  const units = source.pages[0].units;
  // A real declaration paragraph anchor, not a verse locator.
  units.forEach((u, i) => { u.anchor = `p${i + 9}`; });
  units.slice(2).forEach((u) => { u.boundary += "#sec1"; });
  const plan = planScriptureExpansion(source);
  assert.deepEqual(plan.pages[0].chunks.map((c) => [c.start_unit, c.end_unit]), [[1, 2], [3, 5], [6, 7]]);
  assert.match(plan.pages[0].chunks[1].citationUrl, /&id=p11#p11$/);
  assert.equal(plan.summary[0].verses, 0);
  assert.equal(plan.summary[0].paragraphs, 7);
});

test("facsimiles cite source paragraph anchors instead of inventing verse or figure numbers", () => {
  const source = fixture("pgp/abr/fac-3", "paragraph");
  source.pages[0].units.forEach((u) => { u.anchor = `figure1_p${u.number}`; });
  assert.match(planScriptureExpansion(source).pages[0].chunks[0].citationUrl, /&id=figure1_p1#figure1_p1$/);
});

test("chapter signatures remain in the source but never enter searchable inputs", () => {
  const source = fixture("dc-testament/dc/102");
  source.pages[0].supplements = [{ number: 1, text: "Clerk signature.", anchor: "p35", boundary: "dc-testament/dc/102#closing" }];
  const plan = planScriptureExpansion(source);
  assert.equal(plan.pages[0].chunks.length, 3);
  assert.ok(plan.pages[0].chunks.every((c) => !c.text.includes("Clerk signature.")));
  assert.deepEqual(plan.pages[0].excludedUnits.map((u) => u.anchor), ["p35"]);
  assert.equal(source.pages[0].supplements[0].text, "Clerk signature.");
  assert.equal(plan.pages[0].verses, 7);
  assert.equal(plan.pages[0].paragraphs, 0);
});

test("historical Bible closing notes and publication labels are excluded without losing verses", () => {
  for (const path of ["nt/rom/16", "nt/2-tim/4", "ot/mal/4"]) {
    const source = fixture(path);
    source.pages[0].supplements = [{ number: 1, text: "Closing note or publication label.", anchor: "closing1", boundary: `${path}#closing` }];
    const plan = planScriptureExpansion(source);
    assert.equal(plan.pages[0].verses, 7);
    assert.equal(plan.pages[0].chunks.length, 3);
    assert.equal(plan.pages[0].paragraphs, 0);
    assert.equal(plan.pages[0].excludedUnits.length, 1);
  }
});

test("Cowdery's substantive account stays searchable under its actual source anchors", () => {
  const source = fixture("pgp/js-h/1");
  source.pages[0].supplements = [{ number: 1, text: "Oliver Cowdery describes these events thus: substantive account.", anchor: "p76", boundary: "pgp/js-h/1#closing" }];
  const plan = planScriptureExpansion(source);
  assert.equal(plan.pages[0].chunks.at(-1).text, source.pages[0].supplements[0].text);
  assert.match(plan.pages[0].chunks.at(-1).citationUrl, /&id=p76#p76$/);
  assert.equal(plan.pages[0].excludedUnits.length, 0);
});

test("declaration signatures and sign-off are removed without joining across the omitted span", () => {
  const source = fixture("dc-testament/od/2", "paragraph");
  const anchors = ["p10", "p11", "closing1", "p12", "p13", "p14", "p15", "p16", "p17"];
  source.pages[0].units = anchors.map((anchor, i) => ({ number: i + 1, anchor,
    text: ["closing1", "p12", "p13", "p14", "p15"].includes(anchor) ? "Signature attribution." : `Substantive ${anchor}.`,
    boundary: "dc-testament/od/2" }));
  const before = structuredClone(source);
  const plan = planScriptureExpansion(source);
  assert.equal(plan.pages[0].excludedUnits.length, 5);
  assert.deepEqual(plan.pages[0].chunks.map((c) => [c.start_anchor, c.end_anchor]), [["p10", "p11"], ["p16", "p17"]]);
  assert.ok(plan.pages[0].chunks.every((c) => !c.text.includes("Signature attribution.")));
  assert.deepEqual(source, before);
});

test("reject malformed, duplicated, mislabeled and over-limit source data", () => {
  const mutations = [
    (s) => { s.pages.push(structuredClone(s.pages[0])); },
    (s) => { s.pages[0].units[2].number = 4; },
    (s) => { s.pages[0].units[2].anchor = "p1"; },
    (s) => { s.pages[0].units[0].boundary = "other/chapter"; },
    (s) => { s.pages[0].sourceUrl = "https://example.org"; },
    (s) => { s.pages[0].unitKind = "paragraph"; },
    (s) => { s.pages[0].units[0].text = "Oversized source. ".repeat(9000); },
  ];
  for (const mutate of mutations) {
    const source = fixture();
    mutate(source);
    assert.throws(() => planScriptureExpansion(source));
  }
});
