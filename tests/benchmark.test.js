import test from "node:test";
import assert from "node:assert/strict";
import { runBenchmark } from "../src/lib/benchmark.js";

test("runBenchmark builds infra tradeoff ranking with mocked timings", async () => {
  const config = {
    projectDir: "fixtures/basic-next-app",
    packageManager: "npm",
    regressionThresholdPct: 10,
    profiles: [
      { name: "default", command: "true" },
      { name: "optimized", command: "true" }
    ],
    scenarios: [
      { name: "cold-cache", clearCacheBeforeRun: true }
    ]
  };

  const baseline = {
    results: [
      { profile: "default", scenario: "cold-cache", summary: { meanMs: 1 } },
      { profile: "optimized", scenario: "cold-cache", summary: { meanMs: 1 } }
    ]
  };

  const report = await runBenchmark(config, {
    install: false,
    runs: 2,
    baseline,
    cwd: process.cwd()
  });

  assert.equal(report.results.length, 2);
  assert.ok(Array.isArray(report.infraTradeoffs));
  assert.equal(report.infraTradeoffs.length, 2);
  assert.ok(report.results.every((row) => row.summary.meanMs >= 0));
});

