// A pull request does not repeat the local run on GitHub: every workflow starts by hand only.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { parse } from "yaml";

import { ROOT } from "../../scripts/lib/site.ts";

const WORKFLOWS = path.join(ROOT, ".github/workflows");

/** The events that start a workflow. */
function triggers(source: string): string[] {
  const { on } = parse(source) as { on: Record<string, unknown> };
  return Object.keys(on);
}

test("every workflow starts by hand only", async () => {
  const files = await readdir(WORKFLOWS);
  assert.ok(files.includes("codeql.yml"));
  for (const file of files) {
    const source = await readFile(path.join(WORKFLOWS, file), "utf8");
    assert.deepEqual(triggers(source), ["workflow_dispatch"], file);
  }
});

test("a second trigger is noticed after an empty line or a comment", () => {
  const source = "on:\n  workflow_dispatch:\n\n# note\n  pull_request:\n";
  assert.deepEqual(triggers(source), ["workflow_dispatch", "pull_request"]);
});
