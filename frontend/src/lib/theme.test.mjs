// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_THEME,
  getThemeInitScript,
  isValidTheme,
  resolveTheme,
  THEMES,
} from "./theme.ts";

test("THEMES defines green as default plus 5 additional themes", () => {
  assert.equal(DEFAULT_THEME, "green");
  assert.equal(THEMES.length, 6);
  assert.equal(THEMES[0]?.id, "green");
  assert.ok(THEMES.some((theme) => theme.id === "blue"));
});

test("isValidTheme and resolveTheme validate theme ids safely", () => {
  assert.equal(isValidTheme("green"), true);
  assert.equal(isValidTheme("blue"), true);
  assert.equal(isValidTheme("plum"), true);
  assert.equal(isValidTheme("unknown"), false);
  assert.equal(isValidTheme(null), false);
  assert.equal(resolveTheme("indigo"), "indigo");
  assert.equal(resolveTheme("invalid"), DEFAULT_THEME);
});

test("getThemeInitScript references storage key and valid themes", () => {
  const script = getThemeInitScript();
  assert.match(script, /gospel-library-theme/);
  assert.match(script, /"blue"/);
  assert.match(script, /dataset\.theme=t/);
});
