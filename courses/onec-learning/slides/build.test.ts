// Tests of build.ts: the offline route, legacy slides and compiled deck scripts.
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import vm from "node:vm";

import { textParts } from "../../../scripts/lib/html.ts";
import { toBrowserJs } from "../../../tools/lib/browser.ts";
import { buildLearningDeck, courseResources, parseOutput } from "./build.ts";

const COURSE_ROOT = join(import.meta.dirname, "..");

function courseText(path: string): string {
  return readFileSync(join(COURSE_ROOT, path), "utf8");
}

function visibleText(html: string): string {
  return textParts(html).join(" ").replace(/\s+/gu, " ");
}

interface ScrollHint {
  className: string;
  textContent: string;
  removed: boolean;
  classList: { contains(name: string): boolean };
  remove(): void;
}

interface ScrollBlock {
  clientWidth: number;
  scrollWidth: number;
  readonly hint: ScrollHint | null;
  readonly previousElementSibling: ScrollHint | null;
  before(node: ScrollHint): void;
}

function scrollHint(): ScrollHint {
  const hint: ScrollHint = {
    className: "",
    textContent: "",
    removed: false,
    classList: { contains: (name: string): boolean => hint.className === name },
    remove(): void {
      hint.removed = true;
    },
  };
  return hint;
}

function scrollBlock(clientWidth: number, scrollWidth: number): ScrollBlock {
  let hint: ScrollHint | null = null;
  const active = (): ScrollHint | null => (hint === null || hint.removed ? null : hint);
  return {
    clientWidth,
    scrollWidth,
    get hint(): ScrollHint | null {
      return active();
    },
    get previousElementSibling(): ScrollHint | null {
      return active();
    },
    before(node: ScrollHint): void {
      hint = node;
    },
  };
}

function runCodeScroll(
  blocks: readonly ScrollBlock[],
  media: { matches: boolean },
  tables: readonly ScrollBlock[] = [],
): () => void {
  const source = readFileSync(
    join(import.meta.dirname, "../../../tools/course/code-scroll.browser.ts"),
    "utf8",
  );
  let listener: (() => void) | undefined;
  const document = {
    querySelectorAll: (selector: string): readonly ScrollBlock[] =>
      selector === ".table-wrap" ? tables : blocks,
    createElement: (): ScrollHint => scrollHint(),
  };
  const window = {
    matchMedia: (): { matches: boolean } => media,
    addEventListener: (type: string, handler: () => void): void => {
      if (type === "resize") listener = handler;
    },
  };
  vm.runInNewContext(toBrowserJs(source), { document, window });
  return () => {
    listener?.();
  };
}

const BUILT_FILES = [
  "index.html",
  "setup.html",
  "lab.html",
  "audit.html",
  "audit.md",
  "course-look.css",
  "course-variables.css",
  "course.css",
  "primer.html",
  "phone.html",
  "phone-checks.html",
  "phone-ai.html",
  "deck.css",
  "deck-print.css",
  "path.css",
  "code-scroll.js",
  "deck.js",
  "notes.js",
  "phone-notes.js",
];

test("the course build writes the pages, resources and both deck scripts", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "onec-learning-build-"));
  t.after(() => {
    rmSync(dir, { recursive: true, force: true });
  });
  buildLearningDeck(dir);
  for (const name of BUILT_FILES) {
    assert.equal(existsSync(join(dir, name)), true, name);
  }
  checkCoursePages(dir);
  checkDeckAssets(dir);
  const deck = readFileSync(join(dir, "deck.js"), "utf8");
  const notes = readFileSync(join(dir, "notes.js"), "utf8");
  assert.match(deck, /querySelectorAll/);
  assert.doesNotMatch(deck, /declare const sources/u);
  assert.match(notes, /slideNotes/);
});

function checkDeckAssets(dir: string): void {
  for (const name of ["index.html", "deck.css", "deck-print.css"]) {
    assert.equal(
      readFileSync(join(dir, name), "utf8"),
      readFileSync(join(import.meta.dirname, name), "utf8"),
      name,
    );
  }
}

const COURSE_PAGES = [
  "index.html",
  "setup.html",
  "lab.html",
  "audit.html",
  "primer.html",
  "phone.html",
  "phone-checks.html",
  "phone-ai.html",
];

function checkCourseLinks(dir: string): void {
  COURSE_PAGES.forEach((name) => {
    const html = readFileSync(join(dir, name), "utf8");
    const hrefs = [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gu)].map((match) => match[1]);
    const repeated = [...new Set(hrefs.filter((href, index) => hrefs.indexOf(href) !== index))];
    assert.deepEqual(repeated, [], name);
    assert.match(html, /<script src="code-scroll\.js" defer><\/script>/u, name);
    if (name !== "index.html") assert.ok(hrefs.includes("index.html"), name);
  });
}

function checkLegacySlides(dir: string): void {
  const map = readFileSync(join(dir, "index.html"), "utf8");
  const primer = readFileSync(join(dir, "primer.html"), "utf8");
  for (let slide = 1; slide <= 12; slide += 1) {
    const id = `s${String(slide)}`;
    assert.ok(map.includes(`id="${id}"`) && map.includes(`href="primer.html#${id}"`));
    assert.ok(primer.includes(`id="${id}"`));
  }
  assert.equal((map.match(/class="primary"/gu) ?? []).length, 1, "index.html");
}

function checkCoursePages(dir: string): void {
  const read = (name: string) => readFileSync(join(dir, name), "utf8");
  checkCourseLinks(dir);
  checkLegacySlides(dir);
  checkNavigation(read);
  checkAuditBoundaries(read("audit.html"));
}

function checkNavigation(read: (name: string) => string): void {
  const nextSteps: readonly (readonly [string, RegExp])[] = [
    ["setup.html", /class="primary" href="lab\.html"/u],
    ["lab.html", /class="primary" href="audit\.html"/u],
    ["audit.html", /class="primary" href="index\.html#map"/u],
  ];
  for (const [name, pattern] of nextSteps) assert.match(read(name), pattern, name);
}

function checkAuditBoundaries(audit: string): void {
  assert.ok(audit.indexOf('class="scope-box"') < audit.indexOf('id="scope"'));
  for (const phrase of ["Только чтение", "копии учебной базы", "рабочие данные", "рабочей базе"])
    assert.ok(audit.includes(phrase), phrase);
  assert.match(audit, /href="audit\.md" download/u);
}

test("the shared code scroll script marks only wide code blocks on narrow screens", () => {
  const wide = scrollBlock(296, 558);
  const fit = scrollBlock(322, 322);
  const media = { matches: true };
  const resize = runCodeScroll([wide, fit], media);
  const firstHint = wide.hint;
  assert.ok(firstHint);
  assert.equal(firstHint.textContent, "Код можно сдвинуть вбок");
  assert.equal(firstHint.className, "code-scroll-hint");
  assert.equal(fit.hint, null);
  media.matches = false;
  resize();
  assert.equal(wide.hint, null);
  media.matches = true;
  resize();
  assert.ok(wide.hint);
  wide.scrollWidth = 296;
  resize();
  assert.equal(wide.hint, null);
});

test("the shared scroll script names a wide table in its hint", () => {
  const wide = scrollBlock(322, 480);
  const fit = scrollBlock(322, 322);
  runCodeScroll([], { matches: true }, [wide, fit]);
  assert.equal(wide.hint?.textContent, "Таблицу можно сдвинуть вбок");
  assert.equal(fit.hint, null);
});

test("the shared look scrolls code on one line and styles the visible hint", () => {
  const shared = courseText("../../tools/course/course-look.css");
  assert.match(shared, /pre \{[^}]*overflow-x: auto;[^}]*white-space: pre;/su);
  assert.match(shared, /pre \{[^}]*padding: 10px 8px;[^}]*font-size: 0.75rem;/su);
  assert.match(shared, /\.code-scroll-hint \{[^}]*color: var\(--course-ink-strong\);/su);
  const courseCss = courseText("slides/course.css");
  assert.match(courseCss, /\.lead \{[^}]*color: var\(--course-muted\);/su);
  assert.match(courseCss, /\.map-note \{[^}]*color: var\(--course-muted\);/su);
  assert.match(courseCss, /\.map-note strong,\s*\.lead strong \{[^}]*color: inherit;/su);
});

test("the course pages share one look stylesheet and the first screen answers three questions", () => {
  for (const page of COURSE_PAGES) {
    assert.match(courseText(`slides/${page}`), /href="course-look\.css"/u, page);
  }
  const index = courseText("slides/index.html");
  for (const phrase of ["Для кого.", "С чего начать.", "Что получится."])
    assert.ok(index.includes(phrase), phrase);
  assert.match(index, /aria-current="page">Карта курса<\/a>/u);
  assert.doesNotMatch(index, /← Карта курса/u);
  assert.ok(index.includes('<p class="lead">'));
  const route = /<nav class="course-route[^>]*>([\s\S]*?)<\/nav>/u.exec(index)?.[1] ?? "";
  assert.match(route, /<a class="primary" href="setup\.html"/u);
  for (const lesson of ["setup", "lab", "audit"])
    assert.equal(index.split(`href="${lesson}.html"`).length - 1, 1, `one entry to ${lesson}`);
  const lab = visibleText(courseText("slides/lab.html"));
  assert.match(lab, /отбор \(фильтр строк в отчёте\)/u);
  assert.match(lab, /синонимом \(отображаемым именем объекта\)/u);
});

test("the lesson model nests configuration and data inside the infobase", () => {
  const setup = courseText("slides/setup.html");
  const scheme = /<pre class="scheme"[^>]*>([\s\S]*?)<\/pre>/u.exec(setup)?.[1] ?? "";
  assert.ok(scheme.indexOf("Платформа 1С:Предприятие") < scheme.indexOf("Информационной базой"));
  assert.ok(scheme.indexOf("Информационной базой") < scheme.indexOf("«Учебный склад»"));
  assert.ok(scheme.indexOf("«Учебный склад»") < scheme.indexOf("Конфигурация"));
  assert.ok(scheme.indexOf("Конфигурация") < scheme.indexOf("Данные"));
  const plain = visibleText(setup);
  assert.match(
    plain,
    /Пример: платформа работает с информационной базой «Учебный склад»\. В базе лежат конфигурация/u,
  );
  assert.doesNotMatch(plain, /конфигурацию «Учебный склад», а её информационная база/u);
  assert.match(
    courseText("docs/glossary.md"),
    /\| Информационная база, ИБ\s+\| Хранит конфигурацию и данные приложения\./u,
  );
});

test("course texts avoid author-experience wording and use the review date", () => {
  const files = [
    "slides/setup.html",
    "slides/lab.html",
    "slides/audit.html",
    "slides/primer.html",
    "slides/phone.html",
    "slides/phone-ai.html",
    "slides/notes.browser.ts",
    "slides/phone-notes.browser.ts",
    "docs/glossary.md",
    "docs/onboarding.md",
    "docs/audit.md",
    "README.md",
  ];
  for (const path of files) {
    const text = courseText(path);
    assert.doesNotMatch(text, /(?:по )?опы(?:т|ту)\s+автора/iu, path);
    assert.doesNotMatch(text, /16\.12\.2026/u, path);
  }
  for (const page of ["setup.html", "lab.html", "audit.html"]) {
    assert.match(
      courseText(`slides/${page}`),
      /Материалы 1С сверены <time datetime="2026-12-17">17\.12\.2026<\/time>/u,
      page,
    );
  }
  for (const path of ["docs/glossary.md", "docs/onboarding.md", "docs/samples.md"])
    assert.match(courseText(path), /17\.12\.2026/u, path);
});

test("each document names its warehouse and report numbers stay in the report", () => {
  const html = courseText("slides/lab.html");
  const text = visibleText(html);
  for (const phrase of ["10:00 — склад А", "10:01 — склад А", "10:02 — склад Б"])
    assert.ok(text.includes(phrase), phrase);
  const config = html.slice(html.indexOf('id="configuration"'), html.indexOf('id="report"'));
  const result = /<p class="result-note">([\s\S]*?)<\/p>/u.exec(config)?.[1] ?? "";
  assert.match(visibleText(result), /три проведённых документа/u);
  assert.doesNotMatch(visibleText(result), /\d/u);
  const report = visibleText(
    html.slice(html.indexOf('id="report"'), html.indexOf('id="reposting"')),
  );
  assert.match(report, /получите 7/u);
  assert.match(report, /Для склада Б получите 4/u);
  assert.match(report, /отчёт по складу А — 7, по складу Б — 4, копия по всем складам — 11/u);
  assert.match(text, /может оказаться пустым: остатка нет, строки тоже нет/u);
});

test("primer is optional material and does not join the lesson chain", () => {
  const setup = courseText("slides/setup.html");
  const lab = courseText("slides/lab.html");
  const audit = courseText("slides/audit.html");
  const primer = courseText("slides/primer.html");
  assert.match(setup, /class="primary" href="lab\.html"/u);
  assert.match(lab, /class="primary" href="audit\.html"/u);
  assert.match(audit, /class="primary" href="index\.html#map"/u);
  assert.doesNotMatch(audit, /class="primary" href="primer\.html[?"]/u);
  assert.match(audit, /Дополнительно:[\s\S]*href="primer\.html\?from=audit"[\s\S]*презентация/u);
  assert.doesNotMatch(primer, /href="setup\.html"/u);
  assert.match(primer, /href="audit\.html#check"/u);
  assert.doesNotMatch(primer, /Далее:/u);
  assert.match(courseText("slides/index.html"), /<main class="course-map" id="map">/u);
});

test("every file a course page asks for lies next to it on the published site", () => {
  const published = courseResources();
  const lies = (name: string) => published.has(name) || existsSync(join(import.meta.dirname, name));
  const names = [...COURSE_PAGES, ...published.keys()];
  for (const page of names.filter((name) => /\.(?:html|css)$/u.test(name))) {
    const text = published.get(page) ?? courseText(`slides/${page}`);
    // The negative lookahead skips the address of the web, which no file sits next to.
    const asked = text.matchAll(/(?:href="|src="|@import url\(")(?!https?:\/\/)([^"#?:]+)["#?]/gu);
    for (const [, name = ""] of asked) assert.ok(lies(name), `${page}: ${name}`);
  }
});

test("the output directory comes from --result or the first positional argument", () => {
  assert.equal(parseOutput(["--result", "/tmp/a"]), "/tmp/a");
  assert.equal(parseOutput(["/tmp/b"]), "/tmp/b");
  assert.equal(parseOutput(["--result", "/tmp/a", "/tmp/b"]), "/tmp/a");
  assert.throws(() => parseOutput([]), /Usage/u);
  assert.throws(() => parseOutput(["--result", "  "]), /Usage/u);
});

const NARROW_CSS = courseText("slides/deck.css");
const NARROW_HTML = courseText("slides/primer.html");
const BRACE_STEPS: Readonly<Record<string, number>> = { "{": 1, "}": -1 };

function closingBrace(source: string, open: number): number {
  let depth = 0;
  const tail = source.slice(open);
  for (let offset = 0; offset < tail.length; offset += 1) {
    depth += BRACE_STEPS[tail[offset] ?? ""] ?? 0;
    if (depth === 0) return open + offset;
  }
  throw new Error("unclosed media query");
}

function mediaBlock(source: string, query: string): string {
  const start = source.indexOf(query);
  assert.notEqual(start, -1, `missing media query ${query}`);
  const open = source.indexOf("{", start);
  assert.notEqual(open, -1, `missing opening brace for ${query}`);
  return source.slice(open + 1, closingBrace(source, open));
}

function declarations(block: string): Map<string, string> {
  const result = new Map<string, string>();
  const rule = /([^{}]+)\{([^{}]*)\}/gu;
  for (const match of block.matchAll(rule)) {
    const selectors = match[1] ?? "";
    const body = (match[2] ?? "").replace(/\s+/gu, " ").trim();
    for (const selector of selectors.split(",")) {
      const key = selector.replace(/\s+/gu, " ").trim();
      result.set(key, [result.get(key), body].filter(Boolean).join("; "));
    }
  }
  return result;
}

function hasDeclaration(style: string | undefined, property: string, value: string): boolean {
  const pattern = new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*${value}\\s*(?:;|$)`, "u");
  return pattern.test(style ?? "");
}

const NARROW = declarations(mediaBlock(NARROW_CSS, "@media screen and (width <= 700px)"));

test("narrow screen rules override the fixed slide size and zoom", () => {
  const slide = NARROW.get(".slide");
  assert.ok(slide, "missing narrow .slide rule");
  assert.equal(hasDeclaration(slide, "height", "auto"), true);
  assert.equal(hasDeclaration(slide, "width", "100%"), true);
  assert.equal(hasDeclaration(slide, "max-width", "100%"), true);
  assert.equal(hasDeclaration(slide, "transform", "none"), true);
  assert.equal(hasDeclaration(slide, "position", "static"), true);
  assert.equal(hasDeclaration(slide, "overflow", "visible"), true);
  assert.equal(hasDeclaration(slide, "height", "720px"), false);
  assert.doesNotMatch(slide, /scale\(/u);
  const stage = NARROW.get("#stage");
  assert.equal(hasDeclaration(stage, "height", "auto"), true);
  assert.equal(hasDeclaration(stage, "overflow", "visible"), true);
});

test("the narrow page does not scroll sideways and code scrolls inside its block", () => {
  const page = [NARROW.get("html"), NARROW.get("body")].join("; ");
  assert.match(page, /overflow-x\s*:\s*(?:clip|hidden)/u);
  const terminal = NARROW.get(".terminal");
  assert.equal(hasDeclaration(terminal, "max-width", "100%"), true);
  assert.equal(hasDeclaration(terminal, "overflow-x", "auto"), true);
  const code = NARROW.get(".terminal code");
  assert.equal(hasDeclaration(code, "font-size", "0.75rem"), true);
  assert.equal(hasDeclaration(code, "white-space", "pre"), true);
  assert.equal(hasDeclaration(code, "overflow-wrap", "normal"), true);
  assert.match(NARROW_HTML, /<div class="terminal" tabindex="0" aria-label="Код">/u);
  assert.match(NARROW_HTML, /<script src="code-scroll\.js" defer><\/script>/u);
  assert.match(
    NARROW_HTML,
    /<meta name="viewport" content="width=device-width, initial-scale=1" \/>/u,
  );
});

test("the narrow layout rebuilds schemes and the table vertically", () => {
  const gridSelectors = [
    ".layers > div",
    ".flow",
    ".branches",
    ".relay",
    ".route",
    ".decisions",
    ".trial",
    ".toolgrid",
    ".fork",
    ".summary > div",
  ];
  for (const selector of gridSelectors) {
    const style = NARROW.get(selector);
    assert.ok(style, `missing narrow ${selector} rule`);
    assert.match(style, /grid-template-columns\s*:\s*1fr/u, selector);
  }
  assert.equal(hasDeclaration(NARROW.get(".cases thead"), "display", "none"), true);
  assert.equal(
    hasDeclaration(NARROW.get(".cases td::before"), "content", "attr\\(data-label\\)"),
    true,
  );
  assert.equal((NARROW_HTML.match(/<td data-label="/gu) ?? []).length, 6);
});

test("narrow regular text stays at least 16px and labels at least 13px", () => {
  const sizes: [string, number][] = [
    ["p", 16],
    [".lead", 16],
    [".under", 16],
    [".layers span", 16],
    [".card p", 16],
    [".cases td", 16],
    [".outputs p", 16],
    [".decisions p", 16],
    [".trialtask p", 16],
    [".measure p", 16],
    [".summary span", 16],
    ["button", 16],
    ["#counter", 16],
    [".running", 16],
    ["small", 13],
    [".layers em", 13],
    [".terminal label", 13],
    [".cases td::before", 13],
  ];
  for (const [selector, minimum] of sizes) {
    const style = NARROW.get(selector) ?? "";
    const match = /font-size\s*:\s*(\d+(?:\.\d+)?)px/u.exec(style);
    assert.ok(match, `missing narrow font-size for ${selector}`);
    assert.ok(Number(match[1]) >= minimum, `${selector} is below ${String(minimum)}px`);
  }
});
