// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import assert from "node:assert/strict";
import test from "node:test";
import { allSourceFilters } from "../../lib/source-filters.ts";
import { TUTORIAL_STEPS } from "./tutorial-steps.ts";
import {
  getTutorialStorageKey,
  readLocalTutorialCompleted,
  resolveInitialTutorialOpen,
  writeLocalTutorialCompleted,
} from "./tutorial-storage.ts";

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.get(key) ?? null;
    },
    setItem(key, value) {
      store.set(key, value);
    },
  };
}

test("tutorial defines 6 ordered steps limited to active corpus sources", () => {
  assert.equal(TUTORIAL_STEPS.length, 6);
  assert.deepEqual(
    TUTORIAL_STEPS.map((step) => step.id),
    ["welcome", "select", "ask", "verify", "expand", "try"],
  );
  for (const step of TUTORIAL_STEPS) {
    assert.ok(step.headline.length > 0);
    assert.ok(step.body.length > 0);
    for (const sourceId of step.selectedSources) {
      assert.ok(allSourceFilters.includes(sourceId), `Unexpected source: ${sourceId}`);
    }
  }
  assert.deepEqual(TUTORIAL_STEPS[1].selectedSources, ["bofm"]);
  assert.deepEqual(TUTORIAL_STEPS[4].selectedSources, ["bofm", "nt"]);
  assert.deepEqual(TUTORIAL_STEPS[5].selectedSources, ["byu_speech"]);
});

test("tutorial completion is isolated per user and respects server + local state", () => {
  const storage = createMemoryStorage();
  assert.equal(getTutorialStorageKey("user-a"), "gospel-library-tutorial-completed:user-a");

  assert.equal(
    resolveInitialTutorialOpen({ userId: "user-a", serverCompleted: false, storage }),
    true,
  );
  assert.equal(
    resolveInitialTutorialOpen({ userId: "user-a", serverCompleted: true, storage }),
    false,
  );

  writeLocalTutorialCompleted("user-a", storage);
  assert.equal(readLocalTutorialCompleted("user-a", storage), true);
  assert.equal(readLocalTutorialCompleted("user-b", storage), false);

  assert.equal(
    resolveInitialTutorialOpen({ userId: "user-a", serverCompleted: false, storage }),
    false,
  );
  assert.equal(
    resolveInitialTutorialOpen({ userId: "user-b", serverCompleted: false, storage }),
    true,
  );
});

test("storage helpers safely handle throwing browser storage", () => {
  const failingStorage = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("blocked");
    },
  };
  writeLocalTutorialCompleted("user-a", failingStorage);
  assert.equal(readLocalTutorialCompleted("user-a", failingStorage), false);
  assert.equal(
    resolveInitialTutorialOpen({ userId: "user-a", serverCompleted: false, storage: failingStorage }),
    true,
  );
});
