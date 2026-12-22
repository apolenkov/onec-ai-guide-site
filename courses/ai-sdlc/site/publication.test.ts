// The site made from the real texts of the subject: published anchors survive and context carries across chapters.
// Runs in-process on the texts in docs/ and site/, without the exports from the release.

import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { parse } from "yaml";

import { buildPages } from "./build.ts";
import {
  chapterOf,
  chapterOrder,
  optionalChapterOrder,
  optionalTrack,
  topics,
} from "./build-config.ts";

type PageOf = (output: string) => string;

async function builtSite(): Promise<PageOf> {
  const pages = new Map(
    (await buildPages(path.resolve(import.meta.dirname, ".."))).map(({ output, html }) => [
      output,
      html,
    ]),
  );
  return (output) => {
    const html = pages.get(output);
    assert.ok(html, `no page ${output}`);
    return html;
  };
}

function checkTariffTable(page: PageOf): void {
  const decisionMore = page("docs/decision-02.html");
  assert.match(decisionMore, /На один тариф можно подключить от 1 до 100 пользователей/u);
  assert.match(decisionMore, /href="#доступ-и-цены"/u);
  assert.match(decisionMore, /role="region" aria-labelledby="доступ-и-цены" tabindex="0"/u);
  const tariffTable = /aria-labelledby="доступ-и-цены"[^>]*><table>([\s\S]*?)<\/table>/u.exec(
    decisionMore,
  )?.[1];
  assert.ok(tariffTable, "the tariff table is on the second page of the decision");
  assert.deepEqual(
    [...tariffTable.matchAll(/<th scope="col">([^<]+)<\/th>/gu)].map((match) => match[1]),
    ["Тариф", "1 ключ", "10 ключей"],
  );
  assert.deepEqual(
    [...tariffTable.matchAll(/<th scope="row">([^<]+)<\/th>/gu)].map((match) => match[1]),
    ["Базовый", "Проф", "Корп"],
  );
}

function checkChapterLinks(page: PageOf): void {
  const decisionLast = page("docs/decision-03.html");
  assert.match(decisionLast, /href="pilot-02\.html#учебный-пример" data-stage-link/u);
  assert.match(decisionLast, /href="evidence-04\.html#magnit" data-stage-link/u);
  assert.match(page("docs/evidence-04.html"), /id="magnit"/u);
  const pilotMore = page("docs/pilot-02.html");
  assert.match(pilotMore, /id="учебный-пример"/u);
  assert.match(pilotMore, /href="operating-model-02\.html#допуск-выпуск-и-откат" data-stage-link/u);
  assert.match(page("docs/operating-model-02.html"), /id="допуск-выпуск-и-откат"/u);
  assert.match(
    page("docs/measurement-02.html"),
    /href="measurement\.html#с-чего-начать-учет" data-stage-link[^>]*>Как начать вести учет/u,
  );
}

test("data/site.yaml counts the pages the build makes", async () => {
  const root = path.resolve(import.meta.dirname, "..");
  const data: unknown = parse(await fs.readFile(path.join(root, "data/site.yaml"), "utf8"));
  assert.ok(typeof data === "object" && data !== null && "pages" in data);
  assert.equal(data.pages, (await buildPages(root)).length);
});

test("the built guide keeps published anchors and carries context across chapters", async () => {
  const page = await builtSite();
  checkTariffTable(page);
  // The section around the example already is the region named by its heading; a second one would repeat the name.
  assert.match(
    page("practice.html"),
    /<section[^>]*id="experience"[^>]*aria-labelledby="order-demo-title"[\s\S]*<div class="order-demo">/u,
  );
  checkChapterLinks(page);
});

test("every page and nested continuation has one default link to a real place on the course map", async () => {
  const pages = await buildPages(path.resolve(import.meta.dirname, ".."));
  const home = pages.find(({ output }) => output === "index.html");
  assert.ok(home);
  const homeIds = new Set([...home.html.matchAll(/ id="([^"]+)"/gu)].map((match) => match[1]));
  assert.equal(homeIds.size, [...home.html.matchAll(/ id="([^"]+)"/gu)].length);
  for (const { output, html } of pages.filter((page) => page !== home)) {
    const links = [...html.matchAll(/href="([^"]+)" data-course-map/gu)];
    assert.equal(links.length, 1, output);
    const link = links[0]?.[1];
    assert.ok(link, output);
    const target = new URL(link, `file:///course/${output}`);
    assert.equal(target.pathname, "/course/index.html", output);
    assert.ok(homeIds.has(target.hash.slice(1)), `${output}: ${target.hash}`);
  }
  const journey = pages.find(({ output }) => output === "journey.html");
  assert.match(journey?.html ?? "", /href="docs\/tools\.html\?stage=design"/u);
  const practice = pages.find(({ output }) => output === "practice.html");
  assert.match(practice?.html ?? "", /href="templates\/task\.html\?from=workflow"/u);
});

test("one course map links straight to each stage once", async () => {
  const pages = await buildPages(path.resolve(import.meta.dirname, ".."));
  const home = pages.find(({ output }) => output === "index.html");
  const journey = pages.find(({ output }) => output === "journey.html");
  assert.ok(home && journey);
  const stages = [...journey.html.matchAll(/<details class="stage" id="([^"]+)"/gu)].map(
    ([, id]) => {
      assert.ok(id);
      return `journey.html#${id}`;
    },
  );
  assert.equal(stages.length, 7);
  const starts = [...home.html.matchAll(/href="(journey\.html[^"]*)"/gu)].map(([, href]) => href);
  // The first stage opens by default. Keep the example above it in view.
  assert.equal(stages[0], "journey.html#requirements");
  assert.deepEqual(starts, ["journey.html", ...stages.slice(1)]);
  assert.doesNotMatch(journey.html, /<nav[^>]*class="stage-nav"/u);
});

test("the course map has exactly one transition to every chapter of the library", async () => {
  const pages = await buildPages(path.resolve(import.meta.dirname, ".."));
  const home = pages.find(({ output }) => output === "index.html");
  assert.ok(home);
  const counts = internalHtmlTargets(home.html).reduce((map, output) => {
    map.set(output, (map.get(output) ?? 0) + 1);
    return map;
  }, new Map<string, number>());
  for (const topic of topics) {
    for (const source of topic.sources) {
      const [, output] = chapterOf(source);
      assert.equal(counts.get(output), 1, output);
    }
  }
  for (const source of optionalTrack.sources) {
    const [, output] = chapterOf(source);
    assert.equal(counts.get(output), 1, output);
  }
});

interface PageLink {
  href: string;
  text: string;
}

function linksInBlock(html: string, block: RegExp): PageLink[] {
  const content = block.exec(html)?.[1] ?? "";
  return [...content.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a\s*>/gu)].map(
    (match) => ({
      href: match[1] ?? "",
      text: (match[2] ?? "")
        .replace(/<[^>]+>/gu, "")
        .replace(/\s+/gu, " ")
        .trim(),
    }),
  );
}

function courseFooterLinks(html: string): PageLink[] {
  return linksInBlock(html, /<nav class="course-footer"[^>]*>([\s\S]*?)<\/nav>/u);
}

function chapterNextLinks(html: string): PageLink[] {
  return courseFooterLinks(html).filter((link) => link.text.startsWith("Далее"));
}

function coursePageOf(output: string, href: string): string | undefined {
  const target = new URL(href, `file:///course/${output}`);
  if (!target.pathname.startsWith("/course/")) return undefined;
  return decodeURIComponent(target.pathname.slice("/course/".length));
}

function nextLinksForPage(output: string, html: string, special: Map<string, RegExp>): PageLink[] {
  const block = special.get(output);
  return block === undefined ? chapterNextLinks(html) : linksInBlock(html, block);
}

test("every built page has a real next step link inside its block", async () => {
  const pages = await buildPages(path.resolve(import.meta.dirname, ".."));
  const firstSource = chapterOrder[0];
  assert.ok(firstSource);
  const [, firstChapter] = chapterOf(firstSource);
  const special = new Map<string, RegExp>([
    ["index.html", /<li class="course-start">([\s\S]*?)<\/li>/u],
    ["journey.html", /<p class="atlas-next">([\s\S]*?)<\/p>/u],
    ["practice.html", /<p class="guide-next">([\s\S]*?)<\/p>/u],
  ]);
  const expectedTargets = new Map<string, string>([
    ["index.html", "journey.html"],
    ["journey.html", "practice.html"],
    ["practice.html", firstChapter],
    ["templates/task.html", "index.html"],
  ]);
  const pageOutputs = new Set(pages.map(({ output }) => output));
  for (const { output, html } of pages) {
    const links = nextLinksForPage(output, html, special);
    assert.equal(links.length, 1, `${output}: expected one next step link in its block`);
    const link = links[0];
    assert.ok(link, output);
    const target = coursePageOf(output, link.href);
    assert.ok(target !== undefined && pageOutputs.has(target), `${output} -> ${link.href}`);
    assert.notEqual(target, output, output);
    if (output === "templates/task.html") assert.equal(link.href, "../index.html#map");
    assert.equal(expectedTargets.get(output) ?? target, target, output);
  }
});

const UNDERLINE = /text-decoration\s*:\s*underline/su;
const NAV_LINK_CHECKS: readonly [file: string, selector: string][] = [
  ["course-look.css", "a"],
  ["overview.css", ".overview-section a:not(.course-button)"],
  ["atlas.css", ".reader-locator a"],
  ["overview.css", ".process-group li a"],
  ["site.css", "body.chapter .part-navigation a"],
  ["team-reader.css", ".guide-topics a"],
  ["briefing.css", "a"],
];

async function readNavigationStyles(): Promise<{ name: string; text: string }[]> {
  const stylesDir = path.join(import.meta.dirname, "styles");
  const styleNames = (await fs.readdir(stylesDir)).filter((name) => name.endsWith(".css"));
  const siteStyles = await Promise.all(
    styleNames.map(async (name) => ({
      name,
      text: await fs.readFile(path.join(stylesDir, name), "utf8"),
    })),
  );
  const shared = {
    name: "course-look.css",
    text: await fs.readFile(
      path.resolve(import.meta.dirname, "../../../tools/course/course-look.css"),
      "utf8",
    ),
  };
  const briefing = {
    name: "briefing.css",
    text: await fs.readFile(
      path.resolve(import.meta.dirname, "../slides/training/briefing.css"),
      "utf8",
    ),
  };
  return [shared, ...siteStyles, briefing];
}

function hasUnderlinedSelector(css: string, selector: string): boolean {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  return new RegExp(`(?:^|\\n)${escaped}\\s*\\{[^}]*${UNDERLINE.source}`, "su").test(css);
}

test("navigation links are visibly links without hover", async () => {
  const styles = await readNavigationStyles();
  for (const { name, text } of styles) {
    assert.doesNotMatch(
      text,
      /(?:^|\n)\s*a\s*\{[^}]*text-decoration\s*:\s*none/iu,
      `${name}: generic link underline removed`,
    );
  }
  for (const [file, selector] of NAV_LINK_CHECKS) {
    const css = styles.find((item) => item.name === file)?.text ?? "";
    assert.equal(hasUnderlinedSelector(css, selector), true, `${file}: ${selector}`);
  }
  const shared = styles.find((item) => item.name === "course-look.css")?.text ?? "";
  assert.match(shared, /\.course-button,[\s\S]*?\{[^}]*border:\s*1px solid/su);
  assert.match(shared, /\.course-back\s*\{[^}]*border:\s*1px solid[^}]*background:/su);
});

test("every page links the shared course look stylesheet", async () => {
  const pages = await buildPages(path.resolve(import.meta.dirname, ".."));
  for (const { output, html } of pages) {
    assert.match(
      html,
      /<link rel="stylesheet" href="(?:[^"]*\/)?course-look\.css"\s*\/?>/u,
      output,
    );
    assert.match(
      html,
      /<script (?:src|defer src)="(?:[^"]*\/)?code-scroll\.js"(?: defer)?>/u,
      output,
    );
  }
});

test("the map page shows the current place without a back arrow", async () => {
  const pages = await buildPages(path.resolve(import.meta.dirname, ".."));
  const home = pages.find(({ output }) => output === "index.html");
  assert.ok(home);
  assert.match(
    home.html,
    /<a class="course-back" href="#map" aria-current="page">Карта курса<\/a>/u,
  );
  assert.doesNotMatch(home.html, /← Карта курса/u);
});

test("chapter pages keep the hero and card layout and their place in the course", async () => {
  const pages = await buildPages(path.resolve(import.meta.dirname, ".."));
  const page = (output: string): string => pages.find((item) => item.output === output)?.html ?? "";
  const chapter = page("docs/sdlc-research.html");
  const total = String(chapterOrder.length);
  assert.match(chapter, /<header class="chapter-hero course-hero">/u);
  assert.match(chapter, /<div class="chapter-context"><p>Этапы и платформы<\/p><\/div>/u);
  assert.ok(chapter.includes(`<span class="course-step">Глава 1 из ${total}</span>`));
  assert.match(chapter, /<article class="main-article course-card">/u);
  const place = (source: string): string =>
    `Глава ${String(chapterOrder.indexOf(source) + 1)} из ${total}`;
  assert.ok(
    page("docs/evidence.html").includes(
      `<span class="course-step">${place("docs/evidence/evidence.md")}</span>`,
    ),
  );
  assert.ok(
    page("docs/decision.html").includes(
      `<span class="course-step">${place("docs/decision/decision.md")}</span>`,
    ),
  );
  assert.ok(
    page("docs/tools.html").includes(
      `<span class="course-step">${place("docs/tools/tools.md")}</span>`,
    ),
  );
});

test("chapter badges come from the mandatory and optional route data", async () => {
  const pages = await buildPages(path.resolve(import.meta.dirname, ".."));
  const page = (output: string): string => pages.find((item) => item.output === output)?.html ?? "";
  for (const source of chapterOrder) {
    const [, output] = chapterOf(source);
    const badge = `Глава ${String(chapterOrder.indexOf(source) + 1)} из ${String(chapterOrder.length)}`;
    assert.ok(page(output).includes(`<span class="course-step">${badge}</span>`), output);
  }
  for (const source of optionalChapterOrder) {
    const [, output] = chapterOf(source);
    const badge = `По желанию · глава ${String(optionalChapterOrder.indexOf(source) + 1)} из ${String(optionalChapterOrder.length)}`;
    assert.ok(page(output).includes(`<span class="course-step">${badge}</span>`), output);
  }
});

test("the mandatory learning entry links to the optional AI-DLC track, whose chapters stay available", async () => {
  const pages = await buildPages(path.resolve(import.meta.dirname, ".."));
  const page = (output: string): string => pages.find((item) => item.output === output)?.html ?? "";
  const learning = page("docs/learning.html");
  assert.match(learning, /href="ai-dlc\.html"[^>]*>«Переход команды 1С на AWS AI-DLC»/u);
  assert.match(learning, /AI-DLC[^<]*по желанию/u);
  const home = page("index.html");
  assert.match(home, /<section id="library-ai-dlc" aria-labelledby="library-ai-dlc-title">/u);
  assert.ok(home.includes('href="docs/ai-dlc.html"'));
  assert.ok(home.includes('href="docs/ai-dlc/05-sources.html"'));
  for (const { output } of optionalChapterOrder.map((source) => ({
    output: chapterOf(source)[1],
  }))) {
    assert.ok(page(output).includes('<span class="course-step">По желанию · глава '), output);
  }
});

test("narrow tables keep whole words and scroll inside their box", async () => {
  const css = await fs.readFile(path.join(import.meta.dirname, "styles", "site.css"), "utf8");
  assert.match(css, /\.table-wrap\s*\{[^}]*overflow-x:\s*auto/u);
  const narrow = css.slice(css.indexOf("@media (max-width: 700px)"));
  assert.match(narrow, /\.compact-table td\s*\{[^}]*overflow-wrap:\s*normal/u);
  assert.doesNotMatch(narrow, /table-layout:\s*fixed/u);
});

test("the briefing narrow tables keep whole words and scroll inside the table box", async () => {
  const css = await fs.readFile(
    path.join(import.meta.dirname, "../slides/training/briefing.css"),
    "utf8",
  );
  assert.match(css, /th,\s*td\s*\{[^}]*overflow-wrap:\s*normal/su);
  assert.match(css, /th,\s*td\s*\{[^}]*hyphens:\s*manual/su);
  assert.doesNotMatch(css, /table-layout:\s*fixed/u);
  const narrow = css.slice(css.indexOf("@media (max-width: 620px)"));
  assert.match(narrow, /table\s*\{[^}]*display:\s*block/u);
  assert.match(narrow, /table\s*\{[^}]*overflow-x:\s*auto/u);
});

test("practice tabs have no underline, keep the green active state and visible focus", async () => {
  const css = await fs.readFile(path.join(import.meta.dirname, "styles", "map.css"), "utf8");
  const tabs = /\.guide-steps a\s*\{([^}]*)\}/u.exec(css)?.[1] ?? "";
  assert.match(tabs, /text-decoration:\s*none/u);
  assert.doesNotMatch(tabs, /text-decoration:\s*underline/u);
  assert.match(css, /\.guide-steps a:focus-visible\s*\{[^}]*outline:\s*3px solid/u);
  assert.match(
    css,
    /\.guide-steps a\[aria-current="step"\]\s*\{[^}]*background:\s*var\(--course-green\)/su,
  );
});

test("the order figure uses the full grid column", async () => {
  const css = await fs.readFile(
    path.join(import.meta.dirname, "styles", "overview-figure.css"),
    "utf8",
  );
  const figure = /\.order-figure\s*\{([^}]*)\}/u.exec(css)?.[1] ?? "";
  assert.match(figure, /max-width:\s*none/u);
});

test("the first screen paragraphs use one muted color", async () => {
  const css = await fs.readFile(path.join(import.meta.dirname, "styles", "overview.css"), "utf8");
  assert.match(css, /\.overview-hero p\s*\{[^}]*color:\s*var\(--course-muted\)/su);
  assert.match(css, /\.overview-hero strong\s*\{[^}]*color:\s*inherit/su);
});

test("every chapter footer has back and next links", async () => {
  const pages = await buildPages(path.resolve(import.meta.dirname, ".."));
  const chapterPages = pages.filter(
    ({ output }) => output.startsWith("docs/") || output.startsWith("templates/"),
  );
  for (const { output, html } of chapterPages) {
    const links = courseFooterLinks(html);
    assert.ok(
      links.some((link) => link.text.startsWith("Назад") || link.text.startsWith("← Карта курса")),
      `${output}: no back link in footer`,
    );
    assert.equal(
      links.filter((link) => link.text.startsWith("Далее")).length,
      1,
      `${output}: expected one next link in footer`,
    );
  }
});

function checkReadingPath(page: PageOf, order: readonly string[]): void {
  const [first] = order;
  assert.ok(first);
  let current = chapterOf(first)[1];
  const seen = new Set<string>();
  while (current !== "index.html") {
    assert.ok(!seen.has(current), current);
    seen.add(current);
    const [next] = chapterNextLinks(page(current));
    assert.ok(next, current);
    const target = coursePageOf(current, next.href);
    assert.ok(target, current);
    if (target === "index.html") break;
    const [back] = courseFooterLinks(page(target));
    assert.ok(back, target);
    assert.equal(coursePageOf(target, back.href), current, target);
    current = target;
  }
  for (const source of order) assert.ok(seen.has(chapterOf(source)[1]), source);
}

test("back retraces every page of a split chapter on both tracks", async () => {
  const page = await builtSite();
  checkReadingPath(page, chapterOrder);
  checkReadingPath(page, optionalChapterOrder);
});

function internalHtmlTargets(html: string): string[] {
  return [...html.matchAll(/<a\b[^>]*href="([^"]+)"/gu)]
    .map((match) => match[1] ?? "")
    .filter((href) => !href.startsWith("#") && !/^[a-z][a-z0-9+.-]*:/iu.test(href))
    .map((href) => new URL(href, "file:///course/index.html"))
    .filter((target) => target.pathname.endsWith(".html"))
    .map((target) => target.pathname.replace(/^\/course\//u, ""));
}
