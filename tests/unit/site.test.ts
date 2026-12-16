// Tests the shared site constants used by the publication checks and tests.
import assert from "node:assert/strict";
import test from "node:test";

import { NAVIGATION_CLASSES, PRINT_EXCLUDED_SELECTOR } from "../../scripts/lib/site.ts";

test("the printed edition leaves out scripts, styles, navigation and hidden parts", () => {
  assert.equal(
    PRINT_EXCLUDED_SELECTOR,
    "script, style, nav, .chapter-context, .chapter-start, .chapter-continue, .part-navigation, .topic-neighbors, [hidden]",
  );
});

test("every navigation class is a plain class name that is safe in a CSS selector", () => {
  assert.ok(NAVIGATION_CLASSES.length > 0);
  for (const name of NAVIGATION_CLASSES) assert.match(name, /^[a-z]+(-[a-z]+)*$/);
});
