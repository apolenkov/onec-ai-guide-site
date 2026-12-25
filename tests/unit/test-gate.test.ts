import assert from "node:assert/strict";
import { test } from "node:test";

import {
  browserCounts,
  hasSelection,
  listedCount,
  unitCounts,
  verified,
} from "../../scripts/lib/test-gate.ts";

const TAP = `# tests 2
# pass 2
# fail 0
# cancelled 0
# skipped 0
# todo 0`;

const BROWSER = { expected: 2, unexpected: 0, flaky: 0, skipped: 0 };

test("the unit gate requires the full count and rejects skipped or todo tests", () => {
  assert.equal(verified(unitCounts(TAP), 2), true);
  assert.equal(verified(unitCounts(TAP), 3), false);
  for (const name of ["skipped", "todo", "cancelled", "fail"]) {
    const incomplete = TAP.replace("# pass 2", "# pass 1").replace(`# ${name} 0`, `# ${name} 1`);
    assert.equal(verified(unitCounts(incomplete), 2), false, name);
  }
  assert.throws(() => unitCounts(TAP.replace("# todo 0", "")), /TAP count/u);
});

test("the browser gate requires the count and rejects skips, failures and flaky cases", () => {
  const result = (stats: typeof BROWSER): string => JSON.stringify({ stats });
  assert.equal(verified(browserCounts(result(BROWSER)), 2), true);
  assert.equal(verified(browserCounts(result(BROWSER)), 3), false);
  for (const name of ["skipped", "unexpected", "flaky"]) {
    assert.equal(verified(browserCounts(result({ ...BROWSER, expected: 1, [name]: 1 })), 2), false);
  }
  assert.throws(() => browserCounts("{}"), /Playwright stats/u);
  assert.throws(() => browserCounts('{"stats":{"expected":"2"}}'), /test count/u);
});

test("the selected test count is positive and comes from a successful list", () => {
  const report = (skipped: number, errors: unknown[] = []) =>
    JSON.stringify({ stats: { ...BROWSER, expected: 0, skipped }, errors });
  assert.equal(listedCount(report(12)), 12);
  assert.throws(() => listedCount(report(0)), /selected test count/u);
  assert.throws(() => listedCount(report(12, ["failure"])), /listing reported errors/u);
  assert.throws(() => listedCount("{}"), /listing reported errors/u);
});

test("execution options do not lower the full suite floor", () => {
  assert.equal(hasSelection([]), false);
  assert.equal(hasSelection(["--workers", "1"]), false);
  assert.equal(hasSelection(["start.spec.ts"]), true);
  assert.equal(hasSelection(["tests/e2e/start.spec.ts:36"]), true);
  assert.equal(hasSelection(["--grep", "example"]), true);
});
