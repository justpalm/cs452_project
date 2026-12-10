// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import assert from "node:assert/strict";
import test from "node:test";
import {
  isPublicHealthApiPath,
  isPublicPagePath,
  sanitizeNextPath,
} from "./auth-paths.ts";

test("isPublicHealthApiPath allows only health endpoints", () => {
  assert.equal(isPublicHealthApiPath("/api/health"), true);
  assert.equal(isPublicHealthApiPath("/api/health/database"), true);
  assert.equal(isPublicHealthApiPath("/api/healthcheck"), false);
  assert.equal(isPublicHealthApiPath("/api/chat"), false);
});

test("isPublicPagePath keeps login, confirm, and status public while protecting /", () => {
  assert.equal(isPublicPagePath("/login"), true);
  assert.equal(isPublicPagePath("/auth/confirm"), true);
  assert.equal(isPublicPagePath("/status"), true);
  assert.equal(isPublicPagePath("/"), false);
  assert.equal(isPublicPagePath("/conversations"), false);
});

test("sanitizeNextPath blocks external or protocol-relative redirects", () => {
  assert.equal(sanitizeNextPath(null), "/");
  assert.equal(sanitizeNextPath(""), "/");
  assert.equal(sanitizeNextPath("https://evil.example"), "/");
  assert.equal(sanitizeNextPath("//evil.example"), "/");
  assert.equal(sanitizeNextPath("/\\evil.example"), "/");
  assert.equal(sanitizeNextPath("/"), "/");
  assert.equal(sanitizeNextPath("/status"), "/status");
});
