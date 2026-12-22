// Tests that no published address is lost, and that the recorded list cannot be rebuilt without one.
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

import {
  currentAddresses,
  lostAddresses,
  mergedAddresses,
  type PublishedAddresses,
} from "../../scripts/lib/addresses.ts";
import { ROOT } from "../../scripts/lib/site.ts";
import release from "../../scripts/pdf-release.json" with { type: "json" };
import recorded from "../../scripts/published-addresses.json" with { type: "json" };

const OLD: PublishedAddresses = {
  pages: { "index.html": ["map"], "docs/a.html": ["правило", "main"] },
  contextLinks: ["docs/a.html?stage=code#правило"],
  pdfs: ["docs/a.pdf"],
};

test("every recorded address still has its page, its id or its PDF", async () => {
  const current = await currentAddresses(ROOT, Object.keys(release.files));
  assert.deepEqual(lostAddresses(recorded, current), []);
});

test("every address of the current pages and releases is recorded", async () => {
  const current = await currentAddresses(ROOT, Object.keys(release.files));
  assert.deepEqual(
    mergedAddresses(recorded, current),
    recorded,
    "the site has addresses outside the list: run npm run record:addresses",
  );
});

test("the recorded list holds at least the addresses of the first snapshot, 22 December 2026", () => {
  const pages = Object.values(recorded.pages);
  assert.ok(pages.length >= 51, "pages");
  assert.ok(pages.flat().length >= 341, "ids");
  assert.ok(recorded.contextLinks.length >= 25, "links with a reading context");
  assert.ok(recorded.pdfs.length >= 4, "PDFs");
});

test("a removed page, id or PDF is named", () => {
  const withoutId = { ...OLD, pages: { ...OLD.pages, "docs/a.html": ["main"] }, pdfs: [] };
  assert.deepEqual(lostAddresses(OLD, withoutId), [
    "docs/a.html#правило",
    "docs/a.html?stage=code#правило",
    "docs/a.pdf",
  ]);
  const withoutPage = { ...OLD, pages: { "index.html": ["map"] } };
  assert.deepEqual(lostAddresses(OLD, withoutPage), [
    "docs/a.html",
    "docs/a.html#правило",
    "docs/a.html#main",
    "docs/a.html?stage=code#правило",
  ]);
  assert.deepEqual(lostAddresses(OLD, OLD), []);
});

test("recording adds new addresses and keeps every old one", () => {
  const next = {
    pages: { "docs/a.html": ["новое"], "docs/b.html": ["main"] },
    contextLinks: [],
    pdfs: [],
  };
  assert.deepEqual(mergedAddresses(OLD, next), {
    pages: {
      "index.html": ["map"],
      "docs/a.html": ["правило", "main", "новое"],
      "docs/b.html": ["main"],
    },
    contextLinks: OLD.contextLinks,
    pdfs: OLD.pdfs,
  });
});

test("the addresses of a page are its ids and its links with a reading context", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "addresses-"));
  after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "docs"));
  await writeFile(
    path.join(root, "docs", "a.html"),
    '<h1 id="правило">A</h1><a href="../index.html?from=choice#map">b</a><a href="b.html">c</a>' +
      '<a href="https://example.com/?from=choice">d</a>',
  );
  assert.deepEqual(await currentAddresses(root, ["docs/a.pdf"]), {
    pages: { "docs/a.html": ["правило"] },
    contextLinks: ["index.html?from=choice#map"],
    pdfs: ["docs/a.pdf"],
  });
});
