// Проверяем, как адреса распределены между двумя файлами в scripts/.
import assert from "node:assert/strict";
import { test } from "node:test";

import type { PublishedAddresses } from "../../scripts/lib/addresses.ts";
import rest from "../../scripts/published-addresses.json" with { type: "json" };
import chapters from "../../scripts/published-chapter-addresses.json" with { type: "json" };
import { recorded, splitRecorded } from "../../scripts/recorded-addresses.ts";

const CHAPTERS_FILE = "scripts/published-chapter-addresses.json";
const REST_FILE = "scripts/published-addresses.json";

const ADDRESSES: PublishedAddresses = {
  pages: { "index.html": ["map"], "docs/tools.html": ["rule"], "process/code.html": [] },
  contextLinks: ["index.html?stage=code#map"],
  pdfs: ["docs/tools.pdf"],
};

test("chapters go to the chapters file, other pages, links and PDFs stay in the other file", () => {
  assert.deepEqual(splitRecorded(ADDRESSES), {
    [CHAPTERS_FILE]: { pages: { "docs/tools.html": ["rule"] } },
    [REST_FILE]: {
      pages: { "index.html": ["map"], "process/code.html": [] },
      contextLinks: ["index.html?stage=code#map"],
      pdfs: ["docs/tools.pdf"],
    },
  });
});

test("the two files of scripts/ are exactly the split of the recorded list", () => {
  const split = splitRecorded(recorded);
  assert.deepEqual(split[CHAPTERS_FILE], chapters);
  assert.deepEqual(split[REST_FILE], rest);
});
