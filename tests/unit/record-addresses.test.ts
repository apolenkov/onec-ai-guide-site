// Tests the command that records published addresses, on a copy of the repository.
import assert from "node:assert/strict";
import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { repositoryCopy, runScript } from "../helpers/repository-copy.ts";

const listIn = (root: string): Promise<string> =>
  readFile(path.join(root, "scripts", "published-addresses.json"), "utf8");

test("a removed address is named, the command fails and records nothing", async () => {
  const root = await repositoryCopy("record-lost");
  const before = await listIn(root);
  await rm(path.join(root, "sources.html"));
  await writeFile(path.join(root, "extra.html"), '<h1 id="new-place">A</h1>\n');

  const { status, errors } = runScript(root, "record-addresses.ts");
  assert.equal(status, 1);
  assert.match(errors, /^sources\.html$/mu);
  assert.equal(await listIn(root), before);
});

test("a new page and its ids join the list", async () => {
  const root = await repositoryCopy("record-new");
  await writeFile(path.join(root, "extra.html"), '<h1 id="new-place">A</h1>\n');

  assert.deepEqual(runScript(root, "record-addresses.ts"), { status: 0, errors: "" });
  assert.match(await listIn(root), /"extra\.html": \["new-place"\]/u);
});
