// Every page names itself for search and for a chat, and ends with the facts about it.
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { elements, parseDocument } from "../../../scripts/lib/html.ts";
import { REPOSITORY_URL, ROOT, SITE_URL } from "../../../scripts/lib/site.ts";
import { builtPages, chapterPage, linksIn, partOf, textOf } from "./built-pages.ts";
import { homePage, notFoundPage } from "./course-pages.ts";
import { factsFooter, fillFacts, headFacts, headProblems } from "./page-facts.ts";

const FOOTER = /<footer[^>]*>([\s\S]*?)<\/footer>/u;
const TITLE = /<title>([\s\S]*?)<\/title>/u;
const DESCRIPTION = /name="description"\s+property="og:description"\s+content="([^"]*)"/u;
const CANONICAL = /rel="canonical"\s+href="([^"]*)"/u;

/** The pages made from the sources and the page for an unknown address, which is kept by hand. */
async function allPages(): Promise<[output: string, html: string][]> {
  const kept = await readFile(path.join(ROOT, notFoundPage.output), "utf8");
  return [...(await builtPages()), [notFoundPage.output, kept]];
}

test("every page has a title, a description and an address of its own", async () => {
  const pages = await allPages();
  assert.ok(pages.length > 1);
  for (const [output, html] of pages) assert.deepEqual(headProblems(output, html), []);
  for (const pattern of [TITLE, DESCRIPTION, CANONICAL]) {
    const values = pages.map(([, html]) => textOf(partOf(html, pattern)));
    const repeated = values.filter((value, index) => values.indexOf(value) !== index);
    assert.deepEqual(repeated, [], String(pattern));
  }
});

test("the canonical address is the public address of the page", async () => {
  for (const [output, html] of await allPages()) {
    const address = SITE_URL + (output === homePage.output ? "" : output);
    assert.equal(partOf(html, CANONICAL), address);
  }
});

test("an empty description stops the build, and a gap in a head is named", () => {
  assert.throws(
    () => headFacts({ output: "docs/pilot.html", title: "Доработка", description: " " }),
    /No description for docs\/pilot\.html/u,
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

test("a mark with an address outside the course stops the build", () => {
  assert.throws(() => fillFacts("<!-- head:docs/none.html -->"), /docs\/none\.html/u);
  assert.throws(() => fillFacts("<!-- facts:docs/none.html -->"), /docs\/none\.html/u);
});

test("every page ends with the date of the link check, the license, its source and a way to report", async () => {
  for (const [output, html] of await allPages()) {
    const footer = partOf(html, FOOTER);
    assert.match(textOf(footer), /^Ссылки проверены \d{2}\.\d{2}\.\d{4} /u, output);
    const [license, source, report] = linksIn(footer);
    assert.match(license?.href ?? "", /\/licenses\/by\/4\.0/u, output);
    assert.ok(source?.href.startsWith(`${REPOSITORY_URL}blob/main/`), output);
    assert.equal(report?.href, `${REPOSITORY_URL}issues/new?title=${output}`);
  }
});

test("the source of a page is a file of the repository", async () => {
  for (const [output, html] of await allPages()) {
    const href = linksIn(partOf(html, FOOTER))[1]?.href ?? "";
    const file = path.join(ROOT, href.slice(`${REPOSITORY_URL}blob/main/`.length));
    assert.ok((await stat(file)).isFile(), output);
  }
  assert.match(factsFooter("docs/pilot.html", "docs/pilot/pilot.md"), /docs\/pilot\/pilot\.md/u);
});

test("the name of the course at the top leads to the home page", async () => {
  // The deck has no bar of the course: its header holds the way to the contents and the PDF.
  const pages = [...(await builtPages())].filter(([output]) => output !== "training/briefing.html");
  for (const [output, html] of pages) {
    const names = linksIn(html).filter(({ tag }) => tag.includes('class="course-name"'));
    const opened = names.map(({ href }) => new URL(href, `file:///${output}`).pathname);
    assert.deepEqual(opened, ["/index.html"], output);
  }
});

const LEVEL = /^h([1-6])$/u;

test("no page skips a level of headings", async () => {
  for (const [output, html] of await allPages()) {
    const levels = [...elements(parseDocument(html))].flatMap(
      ({ tagName }) => Number(LEVEL.exec(tagName)?.[1] ?? 0) || [],
    );
    levels.forEach((level, index) => {
      assert.ok(level <= (levels[index - 1] ?? 0) + 1, `${output}: h${String(level)}`);
    });
  }
});

test("a part cut inside a section repeats the name of the section", async () => {
  const pages = await builtPages();
  const cut = [...pages].filter(
    ([output, html]) => output !== chapterPage(output) && html.includes("продолжение</span></h2>"),
  );
  assert.deepEqual(
    cut.map(([output]) => output),
    ["docs/measurement-03.html"],
  );
});

test("the page for an unknown address has the colours of the course", async () => {
  const kept = await readFile(path.join(ROOT, notFoundPage.output), "utf8");
  const read = async (file: string) => readFile(path.join(ROOT, file), "utf8");
  const course = (await read("course-variables.css")) + (await read("course-look.css"));
  const variables = kept.match(/--course-[a-z0-9-]+: [^;]+;/gu) ?? [];
  assert.ok(variables.length > 1);
  assert.deepEqual(
    variables.filter((line) => !course.includes(line)),
    [],
  );
});
