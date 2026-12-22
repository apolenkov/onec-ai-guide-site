// The menu and the contents of every page, on the pages built from the real texts.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  builtPages,
  chapterPage,
  idsOf,
  linksIn,
  partOf,
  targetOf,
  textOf,
} from "../built-pages.ts";
import { ownPages, sectionOf } from "../course-pages.ts";
import { addHeadingIds } from "./chapter-links.ts";
import { markdown } from "./chapter-pages.ts";
import { contentsOf, coursePanel, pageContents } from "./course-panel.ts";

const MENU = /<nav class="course-menu" aria-label="Меню курса">([\s\S]*?)<\/nav>/u;
const CONTENTS = /<nav class="page-toc" aria-label="[^"]+">([\s\S]*?)<\/nav>/u;
const ARTICLE = /<main[^>]*>([\s\S]*)<\/main>/u;

/** The pages with the menu: the home page is the list itself, the briefing is a deck. */
async function pagesWithMenu(): Promise<[output: string, html: string][]> {
  const pages = await builtPages();
  return [...pages].filter(
    ([output]) => !["index.html", "training/briefing.html"].includes(output),
  );
}

test("the menu lists the group of the page and marks the page that is open", async () => {
  for (const [output, html] of await pagesWithMenu()) {
    const page = chapterPage(output);
    const links = linksIn(partOf(html, MENU));
    const targets = links.map(({ href }) => targetOf(output, href)?.output);
    for (const neighbor of ownPages(sectionOf(page))) {
      assert.ok(targets.includes(neighbor.output), `${output}: ${neighbor.output}`);
    }
    const current = links.filter(({ tag }) => tag.includes("aria-current="));
    assert.deepEqual(
      current.map(({ href }) => targetOf(output, href)?.output),
      [page],
      output,
    );
    assert.ok(
      current[0]?.tag.includes(`aria-current="${page === output ? "page" : "true"}"`),
      output,
    );
  }
});

test("the top bar is a navigation landmark with a name of its own", async () => {
  for (const [output, html] of await pagesWithMenu()) {
    assert.match(html, /<nav class="course-topbar" aria-label="Навигация курса">/u, output);
    const names = [...html.matchAll(/<nav\b[^>]*aria-label="([^"]+)"/gu)].map(([, name]) => name);
    assert.equal(names.length, [...html.matchAll(/<nav\b/gu)].length, `${output}: unnamed`);
    assert.equal(new Set(names).size, names.length, `${output}: ${names.join(", ")}`);
  }
});

function sectionsOf(html: string): string[] {
  return [...partOf(html, ARTICLE).matchAll(/<h2[^>]* id="([^"]+)"/gu)].map(([, id = ""]) => id);
}

test("the contents name every section of the chapter in order, on all of its pages", async () => {
  const pages = new Map(await pagesWithMenu());
  const chapters = [...pages.keys()].filter((output) => output.startsWith("docs/"));
  for (const output of chapters) {
    const parts = chapters
      .filter((other) => chapterPage(other) === chapterPage(output))
      .toSorted((one, other) => one.length - other.length || one.localeCompare(other));
    const expected = parts.flatMap((part) =>
      sectionsOf(pages.get(part) ?? "").map((id) => `${part}#${id}`),
    );
    const links = linksIn(partOf(pages.get(output) ?? "", CONTENTS)).map(({ href }) => {
      const target = targetOf(output, href);
      return target?.id ? `${target.output}#${target.id}` : "";
    });
    // A chapter with one section shows its subsections as well.
    const sections =
      expected.length > 1 ? links.filter(Boolean) : links.filter((link) => expected.includes(link));
    assert.deepEqual(sections, expected, output);
  }
});

test("every link of the menu and the contents opens a page and a place that exist", async () => {
  const pages = await builtPages();
  // A page is a place too: the empty id stands for its top.
  const places = new Map(
    [...pages].map(([output, html]) => [output, new Set(["", ...idsOf(html)])]),
  );
  for (const [output, html] of await pagesWithMenu()) {
    const panel = partOf(html, /<aside class="course-panel"[^>]*>([\s\S]*?)<\/aside>/u);
    const dead = linksIn(panel).filter(({ href }) => {
      const target = targetOf(output, href);
      return !places.get(target?.output ?? "")?.has(target?.id ?? "");
    });
    assert.deepEqual(dead, [], output);
  }
});

/** The pages a reader without JavaScript opens from each page; a hidden link waits for a script. */
async function openLinks(): Promise<ReadonlyMap<string, readonly string[]>> {
  const pages = await builtPages();
  const targets = [...pages].map(([output, html]): [string, string[]] => {
    const shown = linksIn(html).filter(({ tag }) => !/\shidden\b/u.test(tag));
    return [output, shown.flatMap(({ href }) => targetOf(output, href)?.output ?? [])];
  });
  return new Map(targets);
}

test("two links lead from any page to any other, and a third to a later part of its chapter", async () => {
  const links = await openLinks();
  const follow = (outputs: ReadonlySet<string>): Set<string> =>
    new Set([...outputs, ...[...outputs].flatMap((output) => links.get(output) ?? [])]);
  const all = [...links.keys()];
  for (const from of all) {
    const two = follow(follow(new Set([from])));
    const three = follow(two);
    const far = all.filter((output) => !(output === chapterPage(output) ? two : three).has(output));
    assert.deepEqual(far, [], from);
  }
});

const headingsIn = (text: string) => contentsOf([addHeadingIds(markdown.parse(text, {}))]);

test("a text with one section shows its subsections, a text without sections has no contents", () => {
  const titles = headingsIn("# А\n\n## Б\n\n### В\n\n### Г\n")
    .flat()
    .map(({ title }) => title);
  assert.deepEqual(titles, ["Б", "В", "Г"]);
  const place = { label: "Содержание", pageOutputs: ["docs/a.html"], index: 0 };
  assert.equal(pageContents({ ...place, headings: headingsIn("# А\n") }), "");
});

test("one button opens the menu, or the menu with the contents, without a script", () => {
  const menu = coursePanel("<nav>меню</nav>");
  assert.equal(textOf(partOf(menu, /<summary>(.*?)<\/summary>/u)), "Меню курса");
  const both = coursePanel("<nav>меню</nav>", "<nav>содержание</nav>");
  assert.match(
    both,
    /^<aside class="course-panel" aria-label="Меню и содержание"><details><summary>Меню и содержание<\/summary>/u,
  );
  assert.equal([...both.matchAll(/<summary>/gu)].length, 1);
});
