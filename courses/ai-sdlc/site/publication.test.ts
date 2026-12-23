// The site made from the real texts of the subject: published anchors survive and context carries across chapters.
// Runs in-process on the texts in docs/ and site/, without the exports from the release.

import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { format, getFileInfo, resolveConfig } from "prettier";
import { parse } from "yaml";

import { buildPages } from "./build.ts";
import { builtPages, idsOf } from "./built-pages.ts";
import { PAGE_WEIGHT_LIMIT } from "./page-weight.ts";
import { routes } from "./routes.ts";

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
  const decision = page("docs/decision.html");
  assert.match(decision, /На один тариф можно подключить от 1 до 100 пользователей/u);
  assert.match(decision, /href="#доступ-и-цены"/u);
  assert.match(decision, /role="region" aria-labelledby="доступ-и-цены" tabindex="0"/u);
  const tariffTable = /aria-labelledby="доступ-и-цены"[^>]*><table[^>]*>([\s\S]*?)<\/table>/u.exec(
    decision,
  )?.[1];
  assert.ok(tariffTable, "the tariff table is on the page of the decision");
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
  const decision = page("docs/decision.html");
  assert.match(decision, /href="pilot\.html#учебный-пример"/u);
  assert.match(decision, /href="evidence\.html#magnit"/u);
  assert.match(page("docs/evidence.html"), /id="magnit"/u);
  const pilot = page("docs/pilot.html");
  assert.match(pilot, /id="учебный-пример"/u);
  assert.match(pilot, /href="operating-model\.html#допуск-выпуск-и-откат"/u);
  assert.match(page("docs/operating-model.html"), /id="допуск-выпуск-и-откат"/u);
  assert.match(
    page("docs/measurement.html"),
    /href="#с-чего-начать-учет"[^>]*>Как начать вести учет/u,
  );
}

test("data/site.yaml counts the pages the build makes", async () => {
  const root = path.resolve(import.meta.dirname, "..");
  const data: unknown = parse(await fs.readFile(path.join(root, "data/site.yaml"), "utf8"));
  assert.ok(typeof data === "object" && data !== null && "pages" in data);
  assert.equal(data.pages, (await buildPages(root)).length);
});

test("every page stays light enough to read after formatting", async () => {
  const repository = path.resolve(import.meta.dirname, "../../..");
  for (const [output, html] of await builtPages()) {
    const filepath = path.join(repository, output);
    const { ignored } = await getFileInfo(filepath, {
      ignorePath: path.join(repository, ".prettierignore"),
    });
    const options = { ...(await resolveConfig(filepath)), filepath };
    const bytes = Buffer.byteLength(ignored ? html : await format(html, options));
    assert.ok(bytes <= PAGE_WEIGHT_LIMIT, `${output}: ${String(bytes)} bytes`);
  }
});

test("no page is a continuation and no link leads to a former part", async () => {
  for (const [output, html] of await builtPages()) {
    assert.doesNotMatch(html, /· продолжение|Продолжение главы|Часть \d+ из \d+/u, output);
    assert.doesNotMatch(html, /href="[^":]*-\d{2}\.html/u, output);
  }
});

test("the size guard skips every built page and no source", async () => {
  const repository = path.resolve(import.meta.dirname, "../../..");
  const rules = await fs.readFile(path.join(repository, ".gitattributes"), "utf8");
  const patterns = rules
    .split("\n")
    .filter((line) => line.endsWith(" linguist-generated"))
    .map((line) => line.split(" ")[0]?.slice(1) ?? "");
  const marked = (file: string) =>
    patterns.some((pattern) => path.posix.matchesGlob(file, pattern));
  for (const output of (await builtPages()).keys()) assert.ok(marked(output), output);
  for (const source of ["404.html", "courses/ai-sdlc/site/pages/atlas.html"]) {
    assert.equal(marked(source), false, source);
  }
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

test("every page has one default link to a real place in the contents", async () => {
  const pages = await buildPages(path.resolve(import.meta.dirname, ".."));
  const home = pages.find(({ output }) => output === "index.html");
  assert.ok(home);
  const homeIds = new Set(idsOf(home.html));
  assert.equal(homeIds.size, idsOf(home.html).length);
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

test("the contents link straight to each stage once", async () => {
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
  // The whole page is also the first step of every route and a line in the list of pages below.
  const whole = Array.from({ length: routes.length + 1 }, () => "journey.html");
  assert.deepEqual(starts, ["journey.html", ...stages.slice(1), ...whole]);
  assert.doesNotMatch(journey.html, /<nav[^>]*class="stage-nav"/u);
});

const UNDERLINE = /text-decoration\s*:\s*underline/su;
const NAV_LINK_CHECKS: readonly [file: string, selector: string][] = [
  ["course-look.css", "a"],
  ["overview.css", ".overview-section a"],
  ["atlas.css", ".reader-locator a"],
  ["overview.css", ".process-group li a"],
  ["team-reader.css", ".guide-topics a"],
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
  const briefing = {
    name: "briefing.css",
    text: await fs.readFile(
      path.resolve(import.meta.dirname, "../slides/training/briefing.css"),
      "utf8",
    ),
  };
  return [...siteStyles, briefing];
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
  assert.match(shared, /\.course-button[^{}]*\{[^}]*border:\s*1px solid/su);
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

test("the home page shows the current place without a back arrow", async () => {
  const pages = await buildPages(path.resolve(import.meta.dirname, ".."));
  const home = pages.find(({ output }) => output === "index.html");
  assert.ok(home);
  assert.match(
    home.html,
    /<a class="course-back" href="#library" aria-current="page">Оглавление<\/a>/u,
  );
  assert.doesNotMatch(home.html, /← Оглавление/u);
});

test("chapter pages keep the hero and card layout, their type and their place in the group", async () => {
  const page = await builtSite();
  const chapter = page("docs/sdlc-research.html");
  assert.match(chapter, /<header class="chapter-hero course-hero">/u);
  assert.match(chapter, /<p class="chapter-context">Курс<\/p>/u);
  assert.match(chapter, /<span class="course-step">Курс · 3 из 5<\/span>/u);
  assert.match(chapter, /<main class="reader course-shell main-article" id="main">/u);
  const badges = [
    ["docs/evidence.html", "Почему так · 1 из 3"],
    ["docs/measurement.html", "Как сделать · 4 из 4"],
    ["docs/ai-dlc/05-sources.html", "AI-DLC · 6 из 6"],
    ["templates/case-card.html", "Шаблон"],
  ] as const;
  for (const [output, badge] of badges) {
    assert.ok(page(output).includes(`<span class="course-step">${badge}</span>`), output);
  }
});

test("the course links to the optional AI-DLC chapters without putting them in the way", async () => {
  const page = await builtSite();
  assert.match(page("docs/learning.html"), /href="ai-dlc\.html"[^>]*>«AI-DLC: итог и пять шагов»/u);
  assert.match(page("docs/learning.html"), /AI-DLC[^<]*по желанию/u);
  assert.match(
    page("index.html"),
    /<section id="library-ai-dlc" aria-labelledby="library-ai-dlc-title">/u,
  );
});

test("narrow tables keep whole words and scroll inside their box", async () => {
  const css = await fs.readFile(path.join(import.meta.dirname, "styles", "site.css"), "utf8");
  assert.match(css, /\.table-wrap\s*\{[^}]*overflow-x:\s*auto/u);
  const narrow = css.slice(css.indexOf("@media (width < 760px)"));
  assert.match(narrow, /\.compact-table td\s*\{[^}]*overflow-wrap:\s*normal/u);
  assert.doesNotMatch(narrow, /table-layout:\s*fixed/u);
});

test("the briefing narrow tables keep whole words and scroll inside the table box", async () => {
  const css = await fs.readFile(
    path.join(import.meta.dirname, "../slides/training/briefing.css"),
    "utf8",
  );
  assert.match(css, /th,\s*td\s*\{[^}]*overflow-wrap:\s*normal/su);
  assert.match(css, /th,\s*td\s*\{[^}]*hyphens:\s*none/su);
  assert.doesNotMatch(css, /table-layout:\s*fixed/u);
  const narrow = css.slice(css.indexOf("@media screen and (width < 760px)"));
  assert.match(narrow, /table\s*\{[^}]*display:\s*block/u);
  assert.match(narrow, /table\s*\{[^}]*overflow-x:\s*auto/u);
});

test("the name of a column in a card is at least 14 px", async () => {
  const css = await fs.readFile(path.join(import.meta.dirname, "styles", "site.css"), "utf8");
  const label = /\.table-rows td::before\s*\{([^}]*)\}/u.exec(css)?.[1] ?? "";
  // The small size of the scale is 15 px; the caption size, 13 px, is too small here.
  assert.match(label, /font-size:\s*var\(--course-text-small\)/u);
});

test("on a phone a table of the briefing stands as rows whose cells name their column", async () => {
  const read = async (name: string) =>
    fs.readFile(path.join(import.meta.dirname, "../slides/training", name), "utf8");
  const css = await read("briefing.css");
  const narrow = css.slice(css.indexOf("@media screen and (width < 760px)"));
  assert.match(narrow, /tbody,\s*tr,\s*th,\s*td\s*\{[^}]*display:\s*block/u);
  assert.match(narrow, /td::before\s*\{[^}]*content:\s*attr\(data-label\)/u);
  const tables = (await read("briefing.html")).match(/<table[\s\S]*?<\/table>/gu) ?? [];
  assert.equal(tables.length, 2);
  for (const table of tables) {
    const columns = [...table.matchAll(/<th scope="col">([^<]+)<\/th>/gu)].map(([, name]) => name);
    const rows = table.match(/<tr>[\s\S]*?<\/tr>/gu)?.slice(1) ?? [];
    for (const row of rows) {
      const labels = [...row.matchAll(/<td data-label="([^"]+)">/gu)].map(([, name]) => name);
      assert.deepEqual(labels, columns.slice(1), row);
    }
  }
});

test("every table of a page has a name", async () => {
  for (const [output, html] of await builtPages()) {
    for (const [table] of html.matchAll(/<table\b[^>]*>(?:\s*<caption)?/gu)) {
      assert.match(table, /aria-label="[^"]+"|<caption/u, output);
    }
  }
});

test("practice tabs have no underline and keep the filled active state", async () => {
  const css = await fs.readFile(path.join(import.meta.dirname, "styles", "map.css"), "utf8");
  const tabs = /\.guide-steps a\s*\{([^}]*)\}/u.exec(css)?.[1] ?? "";
  assert.match(tabs, /text-decoration:\s*none/u);
  assert.doesNotMatch(tabs, /text-decoration:\s*underline/u);
  assert.match(
    css,
    /\.guide-steps a\[aria-current="step"\]\s*\{[^}]*background:\s*var\(--course-fill\)/su,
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

test("the visible focus is one rule for every link, summary and control", async () => {
  const styles = await readNavigationStyles();
  const rules = styles.flatMap(({ name, text }) =>
    [...text.matchAll(/([^{}]*:focus-visible[^{}]*)\{([^{}]*)\}/gu)].map(([, , body = ""]) => ({
      name,
      body,
    })),
  );
  const drawn = rules.filter(({ body }) => body.includes("outline:"));
  assert.deepEqual(
    drawn.map(({ name }) => name),
    ["course-look.css"],
  );
  assert.match(drawn[0]?.body ?? "", /outline: 3px solid var\(--course-focus\)/u);
});
