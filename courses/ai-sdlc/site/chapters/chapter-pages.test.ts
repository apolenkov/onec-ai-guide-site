// Guards of chapter-pages.ts: tables, cutting a chapter into pages and the links between its pages.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildChapterOrder,
  chapterOf,
  chapterOrder,
  chapters,
  optionalChapterOrder,
  optionalTrack,
  type Topic,
  topics,
} from "../build-config.ts";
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
  assert.match(html, /<div class="chapter-context"><p>Выбор решения<\/p><\/div>/u);
  assert.match(
    html,
    new RegExp(
      `<span class="course-step">Глава ${String(chapterOrder.indexOf("docs/decision/decision.md") + 1)} из ${String(chapterOrder.length)}<\\/span>`,
      "u",
    ),
  );
  assert.match(html, /<article class="main-article course-card">/u);
}

test("pages link to each other and say which part of the chapter they are", () => {
  const edition = paginateChapter(decision(text), 400);
  const pages = renderChapter(edition, {
    chapterAnchors: new Map([["docs/decision/decision.md", edition.anchors]]),
    outputForSource: new Map([["docs/decision/decision.md", "docs/decision.html"]]),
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

test("the header badge counts chapters in the reading order of each route", () => {
  const place = (source: string, output: string): string => chapterNavigation(source, output).place;
  const total = String(chapterOrder.length);
  assert.equal(
    place("docs/sdlc-research/sdlc-research.md", "docs/sdlc-research.html"),
    `Глава 1 из ${total}`,
  );
  assert.equal(
    place("docs/templates/task.md", "templates/task.html"),
    `Глава ${total} из ${total}`,
  );
  const optionalTotal = String(optionalChapterOrder.length);
  assert.equal(
    place("docs/ai-dlc.md", "docs/ai-dlc.html"),
    `По желанию · глава 1 из ${optionalTotal}`,
  );
  assert.equal(
    place("docs/ai-dlc/05-sources.md", "docs/ai-dlc/05-sources.html"),
    `По желанию · глава ${optionalTotal} из ${optionalTotal}`,
  );
});

test("the reading order walks from the first chapter through the last and back to the map", () => {
  const learning = chapterNavigation("docs/learning/learning.md", "docs/learning.html");
  assert.match(learning.back, /<span>Назад<\/span>[^<]*Измерение результата/u);
  assert.match(
    learning.next,
    /href="\.\.\/templates\/task\.html"[^>]*>.*<span>Далее<\/span> Карточка задачи/u,
  );
  const last = chapterNavigation("docs/templates/task.md", "templates/task.html");
  assert.match(last.back, /<span>Назад<\/span>[^<]*Обучение/u);
  assert.match(last.next, /href="\.\.\/index\.html#map" data-next-step>/u);
  assert.match(last.next, /<span>Далее<\/span> Завершить курс/u);
  const lastOfTopic = chapterNavigation(
    "docs/astra-platform/astra-platform.md",
    "docs/astra-platform.html",
  );
  assert.match(lastOfTopic.next, /<span>Далее<\/span> Разработка и бенчмарки/u);
});

test("the optional AI-DLC track stays published and walks on its own", () => {
  const first = chapterNavigation("docs/ai-dlc.md", "docs/ai-dlc.html");
  assert.match(first.back, /href="\.\.\/index\.html#map"[^>]*>← Карта курса/u);
  assert.match(
    first.next,
    /href="ai-dlc\/01-method\.html"[^>]*>.*<span>Далее<\/span>[^<]*по первоисточникам/u,
  );
  const part = chapterNavigation("docs/ai-dlc/01-method.md", "docs/ai-dlc/01-method.html");
  assert.match(part.back, /<span>Назад<\/span> Переход на AWS/u);
  assert.match(part.next, /href="02-onec\.html"[^>]*>.*<span>Далее<\/span>[^<]*в команде 1С/u);
  const lastPart = chapterNavigation("docs/ai-dlc/05-sources.md", "docs/ai-dlc/05-sources.html");
  assert.match(lastPart.back, /<span>Назад<\/span>[^<]*фон и нерешенное/u);
  assert.match(lastPart.next, /href="\.\.\/\.\.\/index\.html#map" data-next-step>/u);
  for (const source of optionalTrack.sources) {
    assert.ok(!chapterOrder.includes(source), source);
    const navigation = chapterNavigation(source, chapterOf(source)[1]);
    assert.match(navigation.context, /AI-DLC по желанию/u);
    assert.match(navigation.place, /^По желанию · глава /u);
  }
});

test("chapterOrder keeps every published chapter once across both routes", () => {
  const all = [...chapterOrder, ...optionalChapterOrder];
  assert.equal(all.length, chapters.length);
  assert.equal(new Set(all).size, chapters.length);
  assert.deepEqual([...all].toSorted(), chapters.map(([source]) => source).toSorted());
  assert.equal(optionalChapterOrder.length, optionalTrack.sources.length);
  for (const source of optionalTrack.sources) assert.ok(!chapterOrder.includes(source), source);
});

test("chapterOrder rejects missing and extra chapters", () => {
  const withoutDecisionTopics = topics.map((topic) => ({
    ...topic,
    sources: topic.sources.filter((source) => source !== "docs/decision/decision.md"),
  }));
  assert.throws(
    () => buildChapterOrder(withoutDecisionTopics, chapters, optionalTrack.sources),
    /chapterOrder is missing chapters: docs\/decision\/decision\.md/u,
  );
  const withoutDecisionChapters = chapters.filter(
    ([source]) => source !== "docs/decision/decision.md",
  );
  assert.throws(
    () => buildChapterOrder(topics, withoutDecisionChapters, optionalTrack.sources),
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
    () => buildChapterOrder([...topics, duplicate], chapters, optionalTrack.sources),
    /Chapter appears in chapterOrder more than once: docs\/decision\/decision\.md/u,
  );
  const withUnknownParts: Topic = {
    id: "bad-parts",
    title: "Части",
    sources: ["docs/decision/decision.md"],
    parts: [{ chapter: "docs/missing.md", sources: ["docs/decision/extra.md"] }],
  };
  assert.throws(
    () => buildChapterOrder([...topics, withUnknownParts], chapters, optionalTrack.sources),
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
