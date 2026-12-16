// The site made from the real texts of the subject: published anchors survive and context carries across chapters.
// Runs in-process on the texts in docs/ and site/, without the exports from the release.

import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { parse } from "yaml";

import { buildPages } from "./build.ts";
import { chapterOf, topics } from "./build-config.ts";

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
  assert.match(decisionLast, /href="evidence-02\.html#magnit" data-stage-link/u);
  assert.match(page("docs/evidence-02.html"), /id="magnit"/u);
  const pilotMore = page("docs/pilot-02.html");
  assert.match(pilotMore, /id="учебный-пример"/u);
  assert.match(pilotMore, /href="operating-model-02\.html#допуск-выпуск-и-откат" data-stage-link/u);
  assert.match(page("docs/operating-model-02.html"), /id="допуск-выпуск-и-откат"/u);
  assert.match(
    page("docs/measurement-02.html"),
    /href="measurement\.html" data-stage-link[^>]*>Как начать вести учет/u,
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
  assert.match(
    page("practice.html"),
    /<div class="order-demo" role="region" aria-labelledby="order-demo-title">/u,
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
});

test("every built page has a next step", async () => {
  const pages = await buildPages(path.resolve(import.meta.dirname, ".."));
  const special = new Map<string, RegExp>([
    ["index.html", /class="hero-link" href="journey\.html"/u],
    ["journey.html", /class="stage-nav"[\s\S]*href="#design"/u],
    ["practice.html", /class="guide-steps"[\s\S]*href="#choice"/u],
  ]);
  const chapterNext = [
    /class="chapter-continue"[\s\S]*href="/u,
    /<details class="topic-neighbors" open>[\s\S]*?(?:Следующая глава|Следующий шаг)/u,
  ];
  for (const { output, html } of pages) {
    const pattern = special.get(output);
    assert.ok(pattern ? pattern.test(html) : chapterNext.some((item) => item.test(html)), output);
  }
});

test("navigation links are visibly links without hover", async () => {
  const readStyle = (name: string) =>
    fs.readFile(path.join(import.meta.dirname, "styles", name), "utf8");
  const [atlas, map, site] = await Promise.all([
    readStyle("atlas.css"),
    readStyle("map.css"),
    readStyle("site.css"),
  ]);
  assert.match(atlas, /\.phase-group a \{[^}]*text-decoration: underline/su);
  assert.match(map, /\.guide-steps a \{[^}]*text-decoration: underline/su);
  assert.match(site, /body\.chapter \.topic-neighbors a \{[^}]*text-decoration: underline/su);
});

function internalHtmlTargets(html: string): string[] {
  return [...html.matchAll(/<a\b[^>]*href="([^"]+)"/gu)]
    .map((match) => match[1] ?? "")
    .filter((href) => !href.startsWith("#") && !/^[a-z][a-z0-9+.-]*:/iu.test(href))
    .map((href) => new URL(href, "file:///course/index.html"))
    .filter((target) => target.pathname.endsWith(".html"))
    .map((target) => target.pathname.replace(/^\/course\//u, ""));
}
