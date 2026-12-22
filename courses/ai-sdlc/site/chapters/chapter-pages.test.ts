// Guards of chapter-pages.ts: tables, cutting a chapter into pages and the links between its pages.

import assert from "node:assert/strict";
import { test } from "node:test";

import { readingLines } from "../build-config.ts";
import { addHeadingIds } from "./chapter-links.ts";
import {
  chapterNavigation,
  labelTables,
  markdown,
  pageThemes,
  paginateChapter,
  renderChapter,
  renderTokens,
  sectionUnits,
  splitAtHeading,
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
  "## Другое",
  "",
  "| А | Б |",
  "| --- | --- |",
  "| 1 | 2 |",
  "",
].join("\n");

test("a table under a heading is a labelled region; the tariff table also scopes its headers", () => {
  const html = render(labelTables(addHeadingIds(markdown.parse(tariffs, {}))));
  assert.match(
    html,
    /<div class="table-wrap compact-table" role="region" aria-labelledby="доступ-и-цены" tabindex="0"><table>/u,
  );
  assert.match(html, /<th scope="col">Тариф<\/th>/u);
  assert.match(html, /<th scope="row">Базовый<\/th>/u);
  assert.match(html, /<th scope="row">Проф<\/th>/u);
  assert.match(
    html,
    /<div class="table-wrap" role="region" aria-labelledby="другое" tabindex="0"><table>/u,
  );
  assert.doesNotMatch(html, /<th scope="row">1<\/th>/u);
});

test("a table before any heading has only its class", () => {
  const html = render(labelTables(markdown.parse("| А |\n| --- |\n| 1 |\n", {})));
  assert.match(html, /<div class="table-wrap"><table>/u);
  assert.doesNotMatch(html, /role=/u);
});

test("a section list is cut before every heading of the given level", () => {
  const tokens = markdown.parse("# A\n\n## B\n\ntext\n\n## C\n\n### D\n", {});
  assert.deepEqual(
    splitAtHeading(tokens, 2).map((segment) => segment.length),
    [3, 6, 6],
  );
  assert.equal(splitAtHeading([], 2).length, 0);
});

const chapterEnv = { source: "docs/c.md", output: "docs/c.html" };
const long = (heading: string, words: number) => `${heading}\n\n${"слово ".repeat(words)}\n\n`;

test("a section above the limit is cut at its h3 headings; one that cannot be cut stops the build", () => {
  const cuttable = markdown.parse(`## Раздел\n\n${long("### Один", 20)}${long("### Два", 20)}`, {});
  assert.equal(sectionUnits(cuttable, chapterEnv, 400).length, 3);
  const solid = markdown.parse(`## Раздел\n\n${long("", 200)}`, {});
  assert.throws(
    () => sectionUnits(solid, chapterEnv, 300),
    /A section in docs\/c\.md is too large to publish as one unit\./u,
  );
});

const decision = (text: string) => ({
  source: "docs/decision/decision.md",
  output: "docs/decision.html",
  title: "Выбор",
  text,
});

const text = ["# Решение", "", ...[1, 2, 3].map((n) => long(`## Раздел ${String(n)}`, 20))].join(
  "\n",
);

test("a chapter becomes pages of at most the limit, named by their number", () => {
  const edition = paginateChapter(decision(text), 400);
  assert.deepEqual(edition.pageOutputs, [
    "docs/decision.html",
    "docs/decision-02.html",
    "docs/decision-03.html",
  ]);
  assert.equal(edition.teamGuide, false);
  assert.equal(edition.anchors.get("раздел-2")?.output, "docs/decision-02.html");
  assert.equal(edition.anchors.get("решение")?.output, "docs/decision.html");
});

function checkChapterShell(html: string): void {
  assert.match(html, /<header class="chapter-hero course-hero">/u);
  assert.match(html, /<div class="chapter-context"><p>Курс<\/p><\/div>/u);
  assert.match(html, /<span class="course-step">Курс · 4 из 5<\/span>/u);
  assert.match(html, /<article class="main-article course-card">/u);
}

test("pages of a chapter link to each other by part and theme, the last one to the next chapter", () => {
  const edition = paginateChapter(decision(text), 400);
  const pages = renderChapter(edition, {
    chapterAnchors: new Map([["docs/decision/decision.md", edition.anchors]]),
    outputForSource: new Map([["docs/decision/decision.md", "docs/decision.html"]]),
  });
  const [first, second, last] = pages.map(({ html }) => html);
  assert.ok(first && second && last);
  assert.deepEqual(
    pages.map(({ output }) => output),
    edition.pageOutputs,
  );
  assert.match(first, /<title>Выбор · ИИ в разработке 1С<\/title>/u);
  checkChapterShell(first);
  assert.match(
    first,
    /href="decision-02\.html" data-stage-link><span>Далее · Выбор, часть 2<\/span> Раздел 2\u00A0→/u,
  );
  assert.match(first, /<a href="decision\.html" aria-current="page">Часть 1 из 3, вы здесь<\/a>/u);
  assert.match(
    second,
    /href="decision\.html" data-stage-link><span>Назад · Выбор, часть 1<\/span> Раздел 1/u,
  );
  assert.match(second, /<h1>Выбор <span>· продолжение<\/span><\/h1>/u);
  assert.match(second, /<script src="\.\.\/chapter-return\.js" defer>/u);
  assert.doesNotMatch(first + second, /<span>Далее · Курс<\/span>/u);
  assert.match(last, /<span>Далее · Курс<\/span> Первое занятие и упражнения по ролям\u00A0→/u);
});

test("a page above the byte limit stops the build", () => {
  const huge = `# Решение\n\n## Раздел\n\n${"слово ".repeat(5000)}\n`;
  const edition = paginateChapter(decision(huge), 100_000);
  assert.throws(
    () =>
      renderChapter(edition, {
        chapterAnchors: new Map(),
        outputForSource: new Map(),
      }),
    /Generated page exceeds the 20,000-byte limit: docs\/decision\.html/u,
  );
});

test("a page outside the menu stops the build", () => {
  assert.throws(
    () => chapterNavigation("docs/none.html", "docs/none.html"),
    /No menu group lists docs\/none\.html/u,
  );
});

test("the top of a page names its type and its place in the group, and leads to its entry", () => {
  const navigation = chapterNavigation("docs/decision-02.html", "docs/decision.html");
  assert.equal(navigation.home, "../index.html#chapter-docs-decision");
  assert.equal(navigation.context, "<p>Курс</p>");
  assert.equal(navigation.place, "Курс · 4 из 5");
  const optional = chapterNavigation("docs/ai-dlc/05-sources.html", "docs/ai-dlc/05-sources.html");
  assert.equal(optional.home, "../../index.html#chapter-docs-ai-dlc-05-sources");
  assert.equal(optional.place, "AI-DLC · 6 из 6");
});

test("the optional AI-DLC chapters are a line of reading of their own", () => {
  const optional = readingLines.filter((line) => line.includes("docs/ai-dlc.html"));
  assert.equal(optional.length, 1);
  assert.ok(optional[0]?.every((output) => output.startsWith("docs/ai-dlc")));
});

test("a page is named by its first section, a page of lesson parts by the first real theme", () => {
  const themed = (body: string) => addHeadingIds(markdown.parse(body, {}));
  assert.deepEqual(
    pageThemes([themed("# Глава\n\n## Цель\n\n## Матрица\n"), themed("## Тарифы\n")], "Глава"),
    ["Матрица", "Тарифы"],
  );
});

test("the team guide names the headings it links to", () => {
  const tokens = addHeadingIds(markdown.parse("## Другое\n", {}));
  assert.throws(
    () => teamGuideNavigation([tokens], ["docs/team-patterns.html"]),
    /Missing team guide heading: Четыре задания для ИИ/u,
  );
});
