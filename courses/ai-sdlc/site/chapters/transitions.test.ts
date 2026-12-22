// The links at the foot of every page: what the next page belongs to, its name, and the way back.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { readingLines } from "../build-config.ts";
import {
  builtPages,
  chapterPage,
  linksIn,
  type PageLink,
  partOf,
  targetOf,
} from "../built-pages.ts";
import { coursePages, pageAt, sectionOf } from "../course-pages.ts";
import { linkAfter, transitionLink } from "./transitions.ts";

const FOOTER = /<nav class="course-footer"[^>]*>([\s\S]*?)<\/nav>/u;
const HOME = "index.html";

async function pagesWithFooter(): Promise<Map<string, PageLink[]>> {
  const pages = await builtPages();
  const footers = [...pages]
    .filter(([output]) => ![HOME, "training/briefing.html"].includes(output))
    .map(([output, html]): [string, PageLink[]] => [output, linksIn(partOf(html, FOOTER))]);
  return new Map(footers);
}

test("the label and the name are apart, and the arrow stays with the last word", () => {
  const link = { place: "Курс", title: "Своя заявка", href: "a.html" };
  assert.equal(
    transitionLink({ ...link, direction: "Далее" }),
    '<a class="course-button" href="a.html"><span>Далее · Курс</span> Своя заявка\u00A0→</a>',
  );
  assert.equal(
    transitionLink({ ...link, direction: "Назад" }),
    '<a class="course-button course-button-quiet" href="a.html"><span>Назад · Курс</span> Своя заявка</a>',
  );
});

/** What a link of the footer has to say about the page it opens. */
function expectedName(output: string, target: string): RegExp {
  const { title } = pageAt(chapterPage(target));
  if (target === HOME) return /Оглавление/u;
  if (output.startsWith("templates/")) return new RegExp(title, "u");
  // Inside a chapter the label names the chapter and its part, the name is the theme of that part.
  if (chapterPage(output) === chapterPage(target)) {
    const part = /-(\d{2})\.html$/u.exec(target)?.[1] ?? "1";
    return new RegExp(`· ${title}, часть ${String(Number(part))} \\S`, "u");
  }
  return new RegExp(`· ${sectionOf(chapterPage(target)).title} ${title}`, "u");
}

test("every page leads back and on, and both links name the theme and the chapter", async () => {
  const pages = await builtPages();
  for (const [output, links] of await pagesWithFooter()) {
    assert.deepEqual(
      links.map(({ text }) => text.slice(0, "Далее".length)),
      ["Назад", "Далее"],
      output,
    );
    for (const { href, text } of links) {
      const target = targetOf(output, href)?.output ?? "";
      assert.ok(pages.has(target), `${output}: ${href}`);
      assert.notEqual(target, output);
      assert.match(text, expectedName(output, target), output);
    }
    assert.match(links[1]?.text ?? "", /\u00A0→$/u, output);
  }
});

function walk(footers: Map<string, PageLink[]>, first: string): string[] {
  const seen: string[] = [];
  let current = first;
  while (current !== HOME) {
    assert.ok(!seen.includes(current), `${current} twice`);
    seen.push(current);
    const next = targetOf(current, footers.get(current)?.[1]?.href ?? "")?.output ?? HOME;
    const back = footers.get(next)?.[0];
    if (back) assert.equal(targetOf(next, back.href)?.output, current, next);
    current = next;
  }
  return seen;
}

test("each line of reading goes through all its pages to the contents, and back retraces it", async () => {
  const footers = await pagesWithFooter();
  for (const line of readingLines) {
    const [first] = line;
    assert.ok(first);
    assert.deepEqual([...new Set(walk(footers, first).map(chapterPage))], line);
  }
});

test("the lines of reading hold every page but the forms with samples and the briefing", () => {
  const read = readingLines.flat();
  assert.equal(new Set(read).size, read.length);
  const outside = coursePages
    .map(({ output }) => output)
    .filter((output) => !read.includes(output));
  assert.ok(
    outside.every((output) => /^(?:templates|training)\//u.test(output)),
    outside.join(", "),
  );
  assert.throws(
    () => linkAfter("docs/none.html"),
    /No reading order is assigned to docs\/none\.html/u,
  );
});

test("a form and its sample name the chapter and the section they return to", async () => {
  const pages = await builtPages();
  const forms = [...pages].filter(([, html]) => html.includes("data-exercise-back"));
  assert.equal(forms.length, 8);
  for (const [output, html] of forms) {
    const [top, bottom] = linksIn(html).filter(({ tag }) => tag.includes("data-exercise-back"));
    assert.ok(top && bottom, output);
    assert.equal(top.href, bottom.href, output);
    const target = targetOf(output, top.href);
    const title = pageAt(chapterPage(target?.output ?? "")).title;
    assert.match(target?.id ?? "", /^задание-/u, output);
    assert.equal(top.text, `← К заданию в главе «${title}»`, output);
    assert.equal(bottom.text, `Назад · задание в главе ${title}`, output);
  }
});

test("on a phone both links take the whole width", async () => {
  const css = await readFile(path.join(import.meta.dirname, "../styles/course-menu.css"), "utf8");
  const wide = css.indexOf("@media (width >= 760px)");
  assert.match(css.slice(0, wide), /\.course-footer\s*\{[^}]*display: grid;/u);
  assert.doesNotMatch(css.slice(0, wide), /grid-template-columns/u);
  assert.match(css.slice(wide), /\.course-footer\s*\{[^}]*grid-template-columns: repeat\(2,/u);
  assert.match(
    css,
    /\.course-footer \.course-button-quiet > span\s*\{[^}]*color: var\(--course-muted\)/u,
  );
});
