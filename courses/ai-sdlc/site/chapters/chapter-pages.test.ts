// Guards of chapter-pages.ts: tables, cutting a chapter into pages and the links between its pages.

import assert from "node:assert/strict";
import { test } from "node:test";

import { buildChapterOrder, chapterOrder, chapters, type Topic, topics } from "../build-config.ts";
import { addHeadingIds } from "./chapter-links.ts";
import {
  chapterNavigation,
  labelTables,
  markdown,
  paginateChapter,
  renderChapter,
  renderTokens,
  sectionUnits,
  splitAtHeading,
  teamGuideNavigation,
} from "./chapter-pages.ts";
import { chapterPlace, parseStageMap } from "./stage-map.ts";

const render = (tokens: ReturnType<typeof markdown.parse>) => renderTokens(tokens, {});
const emptyStageMap = parseStageMap("");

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
  assert.match(html, /<div class="chapter-context"><p>Выбор решения<\/p><\/div>/u);
  assert.match(html, /<span class="course-step">Тема · Выбор решения<\/span>/u);
  assert.match(html, /<article class="main-article course-card">/u);
}

test("pages link to each other and say which part of the chapter they are", () => {
  const edition = paginateChapter(decision(text), 400);
  const pages = renderChapter(edition, {
    chapterAnchors: new Map([["docs/decision/decision.md", edition.anchors]]),
    outputForSource: new Map([["docs/decision/decision.md", "docs/decision.html"]]),
    stageMap: emptyStageMap,
  });
  const [first, second, last] = pages;
  assert.ok(first && second && last);
  assert.equal(pages.length, 3);
  assert.equal(second.output, "docs/decision-02.html");
  assert.match(first.html, /<title>Выбор · ИИ в разработке 1С<\/title>/u);
  checkChapterShell(first.html);
  assert.match(first.html, /часть 1 из 3/u);
  assert.match(
    first.html,
    /<nav class="course-footer"[^>]*>.*href="decision-02\.html"[^>]*><span>Далее<\/span> Раздел 2 →/u,
  );
  assert.match(first.html, /<li><span aria-current="page">/u);
  assert.doesNotMatch(first.html, /<a href="decision\.html"[^>]*aria-current="page"/u);
  assert.doesNotMatch(first.html, /<span>Далее<\/span> Инструменты/u);
  assert.match(second.html, /href="decision\.html"[^>]*><span>Назад<\/span> Раздел 1/u);
  assert.doesNotMatch(second.html, /<span>Далее<\/span> Инструменты/u);
  assert.match(last.html, /<span>Далее<\/span> Инструменты/u);
  assert.match(second.html, /часть 2 из 3/u);
  assert.match(second.html, /К началу главы: Выбор/u);
  assert.match(second.html, /<script src="\.\.\/chapter-return\.js" defer>/u);
});

test("a page above the byte limit stops the build", () => {
  const huge = `# Решение\n\n## Раздел\n\n${"слово ".repeat(5000)}\n`;
  const edition = paginateChapter(decision(huge), 100_000);
  assert.throws(
    () =>
      renderChapter(edition, {
        chapterAnchors: new Map(),
        outputForSource: new Map(),
        stageMap: emptyStageMap,
      }),
    /Generated page exceeds the 20,000-byte limit: docs\/decision\.html/u,
  );
});

test("a chapter outside every topic stops the build", () => {
  assert.throws(
    () => chapterNavigation("docs/none.md", "docs/none.html"),
    /No topic is assigned to docs\/none\.md/u,
  );
});

test("a chapter links to its topic and to its neighbors in the library", () => {
  const navigation = chapterNavigation("docs/decision/decision.md", "docs/decision.html");
  assert.equal(navigation.home, "../index.html#chapter-docs-decision");
  assert.match(
    navigation.back,
    /href="business-cases\.html"[^>]*><span>Назад<\/span> Бизнес-процессы/u,
  );
  assert.match(navigation.next, /href="tools\.html"[^>]*><span>Далее<\/span> Инструменты →/u);
});

test("the first chapter has no previous link", () => {
  const first = chapterNavigation("docs/sdlc-research/sdlc-research.md", "docs/sdlc-research.html");
  assert.doesNotMatch(first.back, /<span>Назад<\/span>/u);
  assert.match(first.back, /href="\.\.\/index\.html#map"[^>]*>← Карта курса/u);
  assert.match(first.next, /<span>Далее<\/span> Astra Developer Platform и 1С/u);
});

test("a chapter gets a stage badge only when the map links it to one stage", () => {
  const map = parseStageMap(
    '<details class="stage" id="first"><a href="docs/one.html?stage=first">one</a></details><details class="stage" id="second"><a href="docs/two.html?stage=second">two</a><a href="docs/one.html?stage=second">one</a></details>',
  );
  assert.equal(map.total, 2);
  assert.equal(map.chapterStages.get("docs/two.html"), 2);
  assert.equal(map.chapterStages.get("docs/one.html"), undefined);
  assert.equal(chapterPlace("docs/two.html", "Тема", map), "Этап 2 из 2");
  assert.equal(chapterPlace("docs/one.html", "Тема", map), "Тема · Тема");
});

test("the reading order walks chapter, parts, next chapter and practice in both directions", () => {
  const chapter = chapterNavigation("docs/ai-dlc.md", "docs/ai-dlc.html");
  assert.match(chapter.back, /<span>Назад<\/span> Обучение/u);
  assert.match(
    chapter.next,
    /href="ai-dlc\/01-method\.html"[^>]*>.*<span>Далее<\/span>[^<]*по первоисточникам/u,
  );
  const part = chapterNavigation("docs/ai-dlc/01-method.md", "docs/ai-dlc/01-method.html");
  assert.match(part.back, /<span>Назад<\/span> Переход на AWS/u);
  assert.match(part.next, /href="02-onec\.html"[^>]*>.*<span>Далее<\/span>[^<]*в команде 1С/u);
  const lastPart = chapterNavigation("docs/ai-dlc/05-sources.md", "docs/ai-dlc/05-sources.html");
  assert.match(lastPart.back, /<span>Назад<\/span>[^<]*фон и нерешенное/u);
  assert.match(
    lastPart.next,
    /href="\.\.\/\.\.\/templates\/task\.html"[^>]*>.*<span>Далее<\/span> Карточка задачи/u,
  );
  const last = chapterNavigation("docs/templates/task.md", "templates/task.html");
  assert.match(last.back, /<span>Назад<\/span>[^<]*источники/u);
  assert.match(last.next, /href="\.\.\/practice\.html" data-next-step>/u);
  assert.match(last.next, /<span>Далее<\/span> Практика/u);
  const lastOfTopic = chapterNavigation(
    "docs/astra-platform/astra-platform.md",
    "docs/astra-platform.html",
  );
  assert.match(lastOfTopic.next, /<span>Далее<\/span> Разработка и бенчмарки/u);
});

test("chapterOrder keeps every published chapter once", () => {
  assert.equal(chapterOrder.length, chapters.length);
  assert.equal(new Set(chapterOrder).size, chapters.length);
  assert.deepEqual([...chapterOrder].toSorted(), chapters.map(([source]) => source).toSorted());
});

test("chapterOrder rejects missing and extra chapters", () => {
  const withoutDecisionTopics = topics.map((topic) => ({
    ...topic,
    sources: topic.sources.filter((source) => source !== "docs/decision/decision.md"),
  }));
  assert.throws(
    () => buildChapterOrder(withoutDecisionTopics, chapters),
    /chapterOrder is missing chapters: docs\/decision\/decision\.md/u,
  );
  const withoutDecisionChapters = chapters.filter(
    ([source]) => source !== "docs/decision/decision.md",
  );
  assert.throws(
    () => buildChapterOrder(topics, withoutDecisionChapters),
    /chapterOrder names unpublished chapters: docs\/decision\/decision\.md/u,
  );
});

test("chapterOrder rejects duplicate chapters and parts without a chapter", () => {
  const duplicate: Topic = {
    id: "duplicate",
    title: "Повтор",
    sources: ["docs/decision/decision.md"],
  };
  assert.throws(
    () => buildChapterOrder([...topics, duplicate], chapters),
    /Chapter appears in chapterOrder more than once: docs\/decision\/decision\.md/u,
  );
  const withUnknownParts: Topic = {
    id: "bad-parts",
    title: "Части",
    sources: ["docs/decision/decision.md"],
    parts: [{ chapter: "docs/missing.md", sources: ["docs/decision/extra.md"] }],
  };
  assert.throws(
    () => buildChapterOrder([...topics, withUnknownParts], chapters),
    /Parts in topic bad-parts name chapters missing from sources: docs\/missing\.md/u,
  );
});

test("the team guide names the headings it links to", () => {
  const tokens = addHeadingIds(markdown.parse("## Другое\n", {}));
  assert.throws(
    () => teamGuideNavigation([tokens], ["docs/team-patterns.html"]),
    /Missing team guide heading: Четыре задания для ИИ/u,
  );
});
