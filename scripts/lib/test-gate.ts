// A green exit alone does not prove that the tests actually ran.
import { isRecord } from "./json.ts";

export interface Counts {
  total: number;
  passed: number;
  skipped: number;
  todo: number;
  failed: number;
}

function count(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new Error("Missing or invalid test count");
  }
  return value;
}

function tapCount(tap: string, name: string): number {
  const matches = [...tap.matchAll(new RegExp(`^# ${name} (\\d+)$`, "gm"))];
  if (matches.length !== 1) throw new Error(`Missing or ambiguous TAP count: ${name}`);
  return count(Number(matches[0]?.[1]));
}

export function unitCounts(tap: string): Counts {
  return {
    total: tapCount(tap, "tests"),
    passed: tapCount(tap, "pass"),
    skipped: tapCount(tap, "skipped"),
    todo: tapCount(tap, "todo"),
    failed: tapCount(tap, "fail") + tapCount(tap, "cancelled"),
  };
}

export function browserCounts(report: string): Counts {
  const parsed: unknown = JSON.parse(report);
  if (!isRecord(parsed) || !isRecord(parsed.stats)) throw new Error("Missing Playwright stats");
  const stats = parsed.stats;
  const passed = count(stats.expected);
  const failed = count(stats.unexpected) + count(stats.flaky);
  const skipped = count(stats.skipped);
  return { total: passed + failed + skipped, passed, failed, skipped, todo: 0 };
}

export function verified(counts: Counts, minimum: number): boolean {
  return (
    counts.total >= minimum &&
    counts.passed === counts.total &&
    counts.skipped + counts.todo + counts.failed === 0
  );
}

// Playwright's JSON list report marks discovered tests as skipped, not executed.
export function listedCount(report: string): number {
  const parsed: unknown = JSON.parse(report);
  if (!isRecord(parsed) || !Array.isArray(parsed.errors) || parsed.errors.length !== 0) {
    throw new Error("Playwright listing reported errors");
  }
  const counts = browserCounts(report);
  if (counts.total === 0 || counts.total !== counts.skipped) {
    throw new Error("Missing or invalid selected test count");
  }
  return counts.total;
}

// Execution options alone must not lower the full suite's fixed floor.
export function hasSelection(args: readonly string[]): boolean {
  return args.some(
    (arg) =>
      /(?:^|\/)[^/]+\.spec\.[cm]?[jt]s(?::\d+)?$/u.test(arg) ||
      /^--(?:grep|grep-invert|project|shard|last-failed|only-changed)(?:=|$)/u.test(arg) ||
      arg === "-g" ||
      arg === "-gv",
  );
}
