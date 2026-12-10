// AI-assisted: see AI-ATTRIBUTION.md
import assert from "node:assert/strict";
import test from "node:test";
import { isOpenAIAuthenticationError } from "./provider-errors.ts";

test("recognizes authentication failures at every OpenAI stage", () => {
  for (const stage of ["OpenAI embedding request", "OpenAI generation", "Citation screening"]) {
    assert.equal(isOpenAIAuthenticationError(new Error(`${stage} failed (HTTP 401); no automatic retry`)), true);
  }
});

test("does not misclassify unrelated, raw or non-authentication failures", () => {
  for (const error of [null, "HTTP 401", new Error("Database HTTP 401"),
    new Error("OpenAI generation failed (HTTP 429); no automatic retry"),
    new Error("OpenAI generation failed (HTTP 401); no automatic retry secret")]) {
    assert.equal(isOpenAIAuthenticationError(error), false);
  }
});
