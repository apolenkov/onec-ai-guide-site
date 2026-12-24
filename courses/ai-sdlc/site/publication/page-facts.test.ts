// Every page names itself for search and for a chat, keeps the order of its headings and stays light.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { attribute, elements, parseDocument } from "../../../../scripts/lib/html.ts";
import { REPOSITORY_URL, ROOT, SITE_URL } from "../../../../scripts/lib/site.ts";
import release from "../../../../scripts/pdf-release.json" with { type: "json" };
import { buildPages } from "../build.ts";
import { HOME } from "../build-config.ts";
import { partOf, textOf } from "../built-pages.ts";
import type { Page } from "../guide/components/layout.ts";
import { guidePages } from "../guide/guide-pages.ts";
import { headFacts, headProblems } from "./page-facts.ts";

const NOT_FOUND = "404.html";
const TITLE = /<title>([\s\S]*?)<\/title>/u;
const DESCRIPTION = /name="description"\s+property="og:description"\s+content="([^"]*)"/u;
const CANONICAL = /rel="canonical"\s+href="([^"]*)"/u;
const LEVEL = /^h([1-6])$/u;
const WEIGHT_LIMIT = 120_000;

const notFound = await readFile(path.join(ROOT, NOT_FOUND), "utf8");
/** The pages of the guide and the page for an unknown address, which is kept by hand. */
const pages: readonly Page[] = [...guidePages(), { output: NOT_FOUND, html: notFound }];

test("every page has a title, a description and an address of its own", () => {
  for (const { output, html } of pages) assert.deepEqual(headProblems(output, html), []);
  for (const pattern of [TITLE, DESCRIPTION, CANONICAL]) {
    const values = pages.map(({ html }) => textOf(partOf(html, pattern)));
    const repeated = values.filter((value, index) => values.indexOf(value) !== index);
    assert.deepEqual(repeated, [], String(pattern));
  }
});

test("the canonical address is the public address of the page", () => {
  for (const { output, html } of pages)
    assert.equal(partOf(html, CANONICAL), SITE_URL + (output === HOME ? "" : output));
});

test("an empty description stops the build, and a gap in a head is named", () => {
  assert.throws(
    () => headFacts({ output: "start.html", title: "Установка", description: " " }),
    /No description for start\.html/u,
  );
  assert.deepEqual(headProblems("a.html", "<title></title>"), [
    "a.html: no title in the head",
    "a.html: no description in the head",
    "a.html: no og:description in the head",
    "a.html: no og:title in the head",
    "a.html: no canonical in the head",
    "a.html: no icon in the head",
  ]);
});

test("no page skips a level of headings, and every table has a name", () => {
  for (const { output, html } of [...buildPages(), ...pages]) {
    const all = [...elements(parseDocument(html))];
    const levels = all.flatMap(({ tagName }) => Number(LEVEL.exec(tagName)?.[1] ?? 0) || []);
    assert.equal(levels.filter((level) => level === 1).length, 1, output);
    levels.forEach((level, index) => {
      assert.ok(level <= (levels[index - 1] ?? 0) + 1, `${output}: h${String(level)}`);
    });
    for (const table of all.filter(({ tagName }) => tagName === "table"))
      assert.ok(attribute(table, "aria-label"), output);
  }
});

test("a page weighs at most 120 KB and is marked as generated, the page kept by hand is not", async () => {
  const rules = await readFile(path.join(ROOT, ".gitattributes"), "utf8");
  const patterns = rules
    .split("\n")
    .filter((line) => line.endsWith(" linguist-generated"))
    .map((line) => line.split(" ")[0]?.slice(1) ?? "");
  const marked = (file: string): boolean =>
    patterns.some((pattern) => path.posix.matchesGlob(file, pattern));
  for (const { output, html } of buildPages()) {
    assert.ok(Buffer.byteLength(html) <= WEIGHT_LIMIT, output);
    assert.ok(marked(output), output);
  }
  assert.equal(marked(NOT_FOUND), false);
});

test("the page for an unknown address has the look of the site", async () => {
  const tokens = await readFile(
    path.join(import.meta.dirname, "..", "guide", "styles", "tokens.css"),
    "utf8",
  );
  const variables = notFound.match(/--[a-z-]+: [^;]+;/gu) ?? [];
  assert.ok(variables.length > 1);
  assert.deepEqual(
    variables.filter((line) => !tokens.includes(line)),
    [],
  );
});

test("the page for an unknown address leads every former file to its release", () => {
  const links = [...elements(parseDocument(notFound))].filter((element) =>
    attribute(element, "data-path"),
  );
  assert.deepEqual(
    links.map((link) => [attribute(link, "data-path"), attribute(link, "href")]),
    Object.keys(release.files).map((file) => [
      file,
      `${REPOSITORY_URL}releases/download/${release.tag}/${path.posix.basename(file)}`,
    ]),
  );
});
