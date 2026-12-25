import assert from "node:assert/strict";
import { test } from "node:test";

import { browserCounts, unitCounts, verified } from "../../scripts/lib/test-gate.ts";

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
