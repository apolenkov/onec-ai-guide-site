// Guards of chapter-pages.ts: tables, the one page of a chapter and its weight.

import assert from "node:assert/strict";
import { test } from "node:test";

import { readingLines } from "../build-config.ts";
import { addHeadingIds } from "./chapter-links.ts";
import {
  chapterNavigation,
  labelTables,
  markdown,
  parseChapter,
  renderChapter,
  renderTokens,
  teamGuideNavigation,
} from "./chapter-pages.ts";

const render = (tokens: ReturnType<typeof markdown.parse>) => renderTokens(tokens, {});

const tariffs = [
  "## Доступ и цены",
  "",
  "| Тариф | 1 ключ |",
  "| --- | --- |",
  "| Базовый | 10 |",
  "| Проф | 20 |",
  "",
  "## Сторонний прогон Prism",
  "",
  "| А | Б |",
  "| --- | --- |",
  "| 1 | 2 |",
  "",
].join("\n");

test("a table is named and is a labelled region; the tariff table also scopes its headers", () => {
  const html = render(labelTables(addHeadingIds(markdown.parse(tariffs, {}))));
  assert.match(
    html,
    /<div class="table-wrap compact-table" role="region" aria-labelledby="доступ-и-цены" tabindex="0"><table aria-label="Доступ и цены">/u,
  );
  assert.match(html, /<th scope="col">Тариф<\/th>/u);
  assert.match(html, /<th scope="row">Базовый<\/th>/u);
  assert.match(html, /<th scope="row">Проф<\/th>/u);
  // Only the prices keep their columns on a phone: every other table turns into blocks of rows.
  assert.match(
    html,
    /<div class="table-wrap" role="region" aria-labelledby="сторонний-прогон-prism" tabindex="0"><table aria-label="Сторонний прогон Prism">/u,
  );
  assert.doesNotMatch(html, /<th scope="row">1<\/th>/u);
});

test("a table before any heading has only its class", () => {
  const html = render(labelTables(markdown.parse("| А |\n| --- |\n| 1 |\n", {})));
  assert.match(html, /<div class="table-wrap"><table>/u);
  assert.doesNotMatch(html, /role=/u);
});

const decision = (text: string) => ({
  source: "docs/decision/decision.md",
  output: "docs/decision.html",
  title: "Выбор",
  text,
});

const long = (heading: string, words: number) => `${heading}\n\n${"слово ".repeat(words)}\n\n`;

const text = ["# Решение", "", ...[1, 2, 3].map((n) => long(`## Раздел ${String(n)}`, 2000))].join(
  "\n",
);

const render1 = (source: string) => {
  const edition = parseChapter(decision(source));
  return renderChapter(edition, {
    chapterAnchors: new Map([["docs/decision/decision.md", edition.anchors]]),
    outputForSource: new Map([["docs/decision/decision.md", "docs/decision.html"]]),
  });
};

test("a long chapter is one page: every section in order, no parts, then the next chapter", () => {
  const { output, html } = render1(text);
  assert.equal(output, "docs/decision.html");
  assert.ok(Buffer.byteLength(html) > 60_000);
  assert.deepEqual(
    [...html.matchAll(/<h2 id="([^"]+)"/gu)].map(([, id]) => id),
    ["раздел-1", "раздел-2", "раздел-3"],
  );
  assert.match(html, /<title>Выбор · ИИ в разработке 1С<\/title>/u);
  assert.match(html, /<header class="chapter-hero course-hero">/u);
  assert.match(html, /<span class="course-step">Курс · 4 из 5<\/span>/u);
  assert.match(html, /<nav class="page-toc" [^>]*><a href="#раздел-1">Раздел 1<\/a>/u);
  assert.doesNotMatch(html, /продолжение|Часть \d|decision-0/u);
  assert.match(html, /<span>Далее · Курс<\/span> Первое занятие и упражнения по ролям\u00A0→/u);
});

test("a page heavier than 120 KB stops the build", () => {
  const huge = `# Решение\n\n## Раздел\n\n${"слово ".repeat(11_000)}\n`;
  assert.throws(
    () => render1(huge),
    /Generated page is heavier than 120000 bytes: docs\/decision\.html/u,
  );
});

test("a page outside the menu stops the build", () => {
  assert.throws(() => chapterNavigation("docs/none.html"), /No menu group lists docs\/none\.html/u);
});

test("the top of a page names its type and its place in the group, and leads to its entry", () => {
  const navigation = chapterNavigation("docs/decision.html");
  assert.equal(navigation.home, "../index.html#chapter-docs-decision");
  assert.equal(navigation.context, "Курс");
  assert.equal(navigation.place, "Курс · 4 из 5");
  const optional = chapterNavigation("docs/ai-dlc/05-sources.html");
  assert.equal(optional.home, "../../index.html#chapter-docs-ai-dlc-05-sources");
  assert.equal(optional.place, "AI-DLC · 6 из 6");
});

test("the optional AI-DLC chapters are a line of reading of their own", () => {
  const optional = readingLines.filter((line) => line.includes("docs/ai-dlc.html"));
  assert.equal(optional.length, 1);
  assert.ok(optional[0]?.every((output) => output.startsWith("docs/ai-dlc")));
});

test("the team guide names the headings it links to", () => {
  const tokens = addHeadingIds(markdown.parse("## Другое\n", {}));
  assert.throws(
    () => teamGuideNavigation(tokens),
    /Missing team guide heading: Четыре задания для ИИ/u,
  );
});
