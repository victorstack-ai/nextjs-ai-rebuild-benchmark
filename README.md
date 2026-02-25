# nextjs-ai-rebuild-benchmark

This project provides a reproducible Next.js rebuild benchmark so teams can quantify delivery speed, detect regressions, and compare infrastructure tradeoffs before changing CI/runtime strategy.

## Why this exists

Most build regressions are discovered after they slow CI or local delivery. This benchmark runs controlled build scenarios against a pinned Next.js fixture and produces comparable JSON reports.

- **Delivery speed:** run-time metrics per profile/scenario.
- **Regressions:** compare current results with a saved baseline and flag threshold breaches.
- **Infra tradeoffs:** compare default SWC builds with Turbopack builds under cold/warm cache conditions.

## Current version target

Fixture app pins `next@16.1.6` (latest stable at creation time, checked with `npm view next version`).

## Quick start

```bash
npm install
npm run benchmark
```

By default, output is saved to `bench/latest.json` and a baseline (if present) is read from `bench/baseline.json`.

## Useful commands

```bash
# Save first run as baseline
cp bench/latest.json bench/baseline.json

# Override run count and output path
node src/cli.js --runs=5 --out=bench/ci-run.json

# Compare against explicit baseline
node src/cli.js --baseline=bench/baseline.json
```

## Output shape

`bench/latest.json` includes:

- metadata (timestamp, config, detected Next.js version)
- per profile/scenario stats (min, max, mean, median, p95)
- regression findings against baseline
- infra tradeoff ranking by mean build time

## Notes on maintained alternatives

This is intentionally custom code. Maintained public tools exist for generic JS benchmarking, but no maintained single-purpose package was found that combines Next.js rebuild profiles, cache scenarios, and baseline regression gating in one reproducible CLI workflow.

