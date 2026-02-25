import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
import { compareRegression, summarizeDurations } from "./stats.js";

export async function loadConfig(configPath) {
  const absolutePath = resolve(configPath);
  const raw = await readFile(absolutePath, "utf8");
  const config = JSON.parse(raw);
  validateConfig(config);
  return config;
}

function validateConfig(config) {
  if (!config.projectDir) {
    throw new Error("config.projectDir is required");
  }
  if (!Array.isArray(config.profiles) || config.profiles.length === 0) {
    throw new Error("config.profiles must be a non-empty array");
  }
  if (!Array.isArray(config.scenarios) || config.scenarios.length === 0) {
    throw new Error("config.scenarios must be a non-empty array");
  }
}

export async function ensureDependencies(projectDir, packageManager) {
  const nodeModulesPath = resolve(projectDir, "node_modules");
  const exists = await pathExists(nodeModulesPath);
  if (exists) {
    return;
  }
  await runShell(`${packageManager} install --no-audit --no-fund`, projectDir);
}

export async function detectNextVersion(projectDir) {
  const packageJsonPath = resolve(projectDir, "package.json");
  const packageJson = JSON.parse(await readFile(packageJsonPath, "utf8"));
  return packageJson.dependencies?.next || packageJson.devDependencies?.next || "unknown";
}

export async function runBenchmark(config, options = {}) {
  const projectDir = resolve(options.cwd || process.cwd(), config.projectDir);
  const runs = options.runs ?? config.runs ?? 3;
  const threshold = config.regressionThresholdPct ?? 15;
  const baseline = options.baseline ?? null;

  if (options.install !== false) {
    await ensureDependencies(projectDir, config.packageManager || "npm");
  }

  const results = [];
  for (const profile of config.profiles) {
    for (const scenario of config.scenarios) {
      const durations = [];
      for (let runNumber = 1; runNumber <= runs; runNumber += 1) {
        if (scenario.clearCacheBeforeRun) {
          await clearNextCache(projectDir);
        }
        const durationMs = await timedRun(profile.command, projectDir);
        durations.push(durationMs);
        console.log(
          `[${profile.name}/${scenario.name}] run ${runNumber}/${runs}: ${durationMs.toFixed(2)}ms`
        );
      }
      const summary = summarizeDurations(durations);
      const row = {
        profile: profile.name,
        scenario: scenario.name,
        command: profile.command,
        clearCacheBeforeRun: Boolean(scenario.clearCacheBeforeRun),
        durationsMs: durations,
        summary
      };
      if (baseline) {
        const baselineRow = findBaselineRow(baseline, profile.name, scenario.name);
        if (baselineRow) {
          row.regression = compareRegression(
            summary.meanMs,
            baselineRow.summary.meanMs,
            threshold
          );
        }
      }
      results.push(row);
    }
  }

  const infraTradeoffs = [...results]
    .sort((a, b) => a.summary.meanMs - b.summary.meanMs)
    .map((entry, index) => ({
      rank: index + 1,
      profile: entry.profile,
      scenario: entry.scenario,
      meanMs: entry.summary.meanMs
    }));

  return {
    generatedAt: new Date().toISOString(),
    runs,
    regressionThresholdPct: threshold,
    nextVersion: await detectNextVersion(projectDir),
    projectDir: config.projectDir,
    results,
    infraTradeoffs
  };
}

export async function writeReport(outputPath, report) {
  const absolutePath = resolve(outputPath);
  await mkdir(resolve(absolutePath, ".."), { recursive: true });
  await writeFile(absolutePath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
}

function findBaselineRow(baseline, profile, scenario) {
  if (!baseline || !Array.isArray(baseline.results)) {
    return null;
  }
  return baseline.results.find((entry) => entry.profile === profile && entry.scenario === scenario);
}

async function clearNextCache(projectDir) {
  await rm(resolve(projectDir, ".next", "cache"), { recursive: true, force: true });
}

async function timedRun(command, cwd) {
  const started = process.hrtime.bigint();
  await runShell(command, cwd);
  const elapsedNs = process.hrtime.bigint() - started;
  return Number(elapsedNs) / 1_000_000;
}

function runShell(command, cwd) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(command, { cwd, shell: true, stdio: "inherit" });
    child.on("error", rejectPromise);
    child.on("close", (code) => {
      if (code === 0) {
        resolvePromise();
        return;
      }
      rejectPromise(new Error(`Command failed (${code}): ${command}`));
    });
  });
}

async function pathExists(targetPath) {
  try {
    await stat(targetPath);
    return true;
  } catch {
    return false;
  }
}

