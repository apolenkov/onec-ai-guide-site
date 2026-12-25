// Tests the command that builds the site and compares it with the root, on a copy of the repository.
import assert from "node:assert/strict";
import { appendFile, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { repositoryCopy, runScript } from "../helpers/repository-copy.ts";

test("the check fails on a changed, an unbuilt and a stale page and writes nothing", async () => {
  const root = await repositoryCopy("build-check");
  assert.deepEqual(runScript(root, "build-site.ts", "--check"), { status: 0, errors: "" });

  const home = path.join(root, "index.html");
  await appendFile(home, "<!-- by hand -->\n");
  await writeFile(path.join(root, "extra.html"), "<!doctype html>\n");
  const slides = "courses/onec-learning/slides";
  await writeFile(path.join(root, slides, "deck.html"), "<!doctype html>\n");
  await appendFile(
    path.join(root, "courses", "ai-sdlc", "site", "icon.svg"),
    "<!-- new source -->\n",
  );

  const { status, errors } = runScript(root, "build-site.ts", "--check");
  assert.equal(status, 1);
  assert.match(errors, /^index\.html: differs from the build$/mu);
  assert.match(errors, /^icon\.svg: differs from the build$/mu);
  assert.match(errors, /^extra\.html: not built from the course sources/mu);
  assert.match(errors, /^courses\/onec-learning\/slides\/deck\.html: not built from/mu);
  assert.match(await readFile(home, "utf8"), /<!-- by hand -->/u);
});

test("the build writes the pages of the sources over the root", async () => {
  const root = await repositoryCopy("build-write");
  const home = path.join(root, "index.html");
  const published = await readFile(home, "utf8");
  await writeFile(home, "spoiled\n");

  assert.equal(runScript(root, "build-site.ts").status, 0);
  assert.equal(await readFile(home, "utf8"), published);
});
