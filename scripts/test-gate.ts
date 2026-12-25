// Runs the existing test runners and refuses a missing, shortened or incomplete report.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { ROOT } from "./lib/site.ts";
import { browserCounts, type Counts, unitCounts, verified } from "./lib/test-gate.ts";

const MAX_REPORT_BYTES = 33_554_432;
const PLAYWRIGHT = path.join(ROOT, "node_modules", "@playwright", "test", "cli.js");

interface Result {
  counts: Counts;
  passed: boolean;
}

function unit(args: readonly string[]): Result {
  const result = spawnSync(process.execPath, ["--test", "--test-reporter=tap", ...args], {
    encoding: "utf8",
    maxBuffer: MAX_REPORT_BYTES,
    stdio: ["ignore", "pipe", "inherit"],
  });
  if (result.error) throw result.error;
  process.stdout.write(result.stdout);
  return { counts: unitCounts(result.stdout), passed: result.status === 0 };
}

function browser(args: readonly string[]): Result {
  const folder = mkdtempSync(path.join(tmpdir(), "browser-test-result-"));
  try {
    const report = path.join(folder, "result.json");
    const result = spawnSync(
      process.execPath,
      [PLAYWRIGHT, "test", "--reporter=list,json", ...args],
      {
        env: { ...process.env, PLAYWRIGHT_JSON_OUTPUT_FILE: report },
        stdio: "inherit",
      },
    );
    if (result.error) throw result.error;
    return { counts: browserCounts(readFileSync(report, "utf8")), passed: result.status === 0 };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

function main(): void {
  const [mode, floor, ...args] = process.argv.slice(2);
  const minimum = Number(floor);
  if (!Number.isSafeInteger(minimum) || minimum <= 0 || (mode !== "unit" && mode !== "browser")) {
    throw new Error(
      "Usage: node scripts/test-gate.ts unit|browser <minimum> [test runner arguments]",
    );
  }
  const { counts, passed } = mode === "unit" ? unit(args) : browser(args);
  console.log(`Test gate: ${JSON.stringify(counts)}, minimum=${String(minimum)}`);
  if (!passed || !verified(counts, minimum)) process.exitCode = 1;
}

if (import.meta.main) main();
