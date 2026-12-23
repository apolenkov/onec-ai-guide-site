// Tests the pages of the repository root as readers get them.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { listFiles, ROOT } from "../../scripts/lib/site.ts";

test("no page has invisible marks inside its words: they get into a copied text", async () => {
  const pages = await listFiles([".html"]);
  assert.ok(pages.includes("index.html"));
  for (const page of pages)
    assert.doesNotMatch(
      await readFile(path.join(ROOT, page), "utf8"),
      /[\u00AD\u2060]|&shy;/u,
      page,
    );
});
