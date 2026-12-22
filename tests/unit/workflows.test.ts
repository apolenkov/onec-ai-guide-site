// A pull request does not repeat the local run on GitHub: every workflow starts by hand only.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { ROOT } from "../../scripts/lib/site.ts";

const WORKFLOWS = path.join(ROOT, ".github/workflows");
const BY_HAND = /^on:\n {2}workflow_dispatch:\n(?! {2})/m;

test("every workflow starts by hand only", async () => {
  const files = await readdir(WORKFLOWS);
  assert.ok(files.includes("codeql.yml"));
  const started = await Promise.all(
    files.map(async (file) => ({
      file,
      byHand: BY_HAND.test(await readFile(path.join(WORKFLOWS, file), "utf8")),
    })),
  );
  assert.deepEqual(
    started.filter(({ byHand }) => !byHand).map(({ file }) => file),
    [],
  );
});

test("a workflow that a pull request starts too is noticed", () => {
  assert.doesNotMatch("on:\n  workflow_dispatch:\n  pull_request:\n", BY_HAND);
  assert.doesNotMatch("on:\n  pull_request:\n  workflow_dispatch:\n", BY_HAND);
});
