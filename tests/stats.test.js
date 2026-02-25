import test from "node:test";
import assert from "node:assert/strict";
import { compareRegression, quantile, summarizeDurations } from "../src/lib/stats.js";

test("summarizeDurations calculates key statistics", () => {
  const summary = summarizeDurations([100, 300, 200]);
  assert.equal(summary.count, 3);
  assert.equal(summary.minMs, 100);
  assert.equal(summary.maxMs, 300);
  assert.equal(summary.meanMs, 200);
  assert.equal(summary.medianMs, 200);
  assert.equal(summary.p95Ms, 290);
});

test("quantile handles exact indexes", () => {
  assert.equal(quantile([1, 2, 3, 4], 0.5), 2.5);
});

test("compareRegression flags threshold breaches", () => {
  const result = compareRegression(130, 100, 20);
  assert.equal(result.pctChange, 30);
  assert.equal(result.regression, true);
});

