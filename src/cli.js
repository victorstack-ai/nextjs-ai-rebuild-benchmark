import { readFile } from "node:fs/promises";
import { loadConfig, runBenchmark, writeReport } from "./lib/benchmark.js";

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const config = await loadConfig(args.config);
  const baseline = await loadBaseline(args.baseline);
  const report = await runBenchmark(config, {
    cwd: process.cwd(),
    runs: args.runs,
    baseline,
    install: args.install
  });
  await writeReport(args.out, report);
  printSummary(report);
}

function parseArgs(argv) {
  const args = {
    config: "benchmark.config.json",
    out: "bench/latest.json",
    baseline: "bench/baseline.json",
    runs: undefined,
    install: true
  };

  for (const token of argv) {
    if (token.startsWith("--config=")) args.config = token.split("=")[1];
    else if (token.startsWith("--out=")) args.out = token.split("=")[1];
    else if (token.startsWith("--baseline=")) args.baseline = token.split("=")[1];
    else if (token.startsWith("--runs=")) args.runs = Number(token.split("=")[1]);
    else if (token === "--skip-install") args.install = false;
  }
  return args;
}

async function loadBaseline(path) {
  try {
    const raw = await readFile(path, "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function printSummary(report) {
  console.log(`\nBenchmark complete for Next.js ${report.nextVersion}`);
  const regressions = report.results.filter((row) => row.regression?.regression);
  if (regressions.length === 0) {
    console.log("No regressions above threshold.");
  } else {
    for (const row of regressions) {
      console.log(
        `Regression: ${row.profile}/${row.scenario} ${row.regression.pctChange}% slower than baseline`
      );
    }
  }
  const fastest = report.infraTradeoffs[0];
  if (fastest) {
    console.log(
      `Fastest profile/scenario: ${fastest.profile}/${fastest.scenario} (${fastest.meanMs}ms mean)`
    );
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});

