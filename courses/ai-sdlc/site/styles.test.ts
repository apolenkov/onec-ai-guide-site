// Tests the stylesheets of the guide: their scales, breakpoints, colors and the elements their rules are for.
// The measures of the shown pages are in tests/e2e/look.spec.ts.

import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import stylelint from "stylelint";

import { builtPages, subjectRoot } from "./built-pages.ts";
import { at } from "./checked.ts";

const REPOSITORY = path.resolve(subjectRoot, "../..");
const STYLES = path.join(subjectRoot, "site/styles");
const BRIEFING = path.join(subjectRoot, "slides/training/briefing.css");
const LEARNING = path.join(REPOSITORY, "courses/onec-learning/slides");
const COURSE_TOOLS = path.join(REPOSITORY, "tools/course");

interface Sheet {
  name: string;
  css: string;
}

async function readSheet(file: string): Promise<Sheet> {
  const css = await fs.readFile(file, "utf8");
  return { name: path.basename(file), css: css.replace(/\/\*[\s\S]*?\*\//gu, "") };
}

async function filesIn(folder: string, extension: string): Promise<string[]> {
  const names = await fs.readdir(folder);
  return names.filter((name) => name.endsWith(extension)).map((name) => path.join(folder, name));
}

async function siteSheets(): Promise<Sheet[]> {
  return Promise.all((await filesIn(STYLES, ".css")).map(readSheet));
}

/** The selectors of the rules that hold declarations; a list of selectors gives one for each. */
function selectorsOf(css: string): string[] {
  return [...css.matchAll(/([^{}]+)\{[^{}]*\}/gu)]
    .map(([, prelude = ""]) => prelude.replace(/^[\s\S]*;/u, "").trim())
    .filter((prelude) => !prelude.startsWith("@"))
    .flatMap((prelude) => prelude.split(/,(?![^(]*\))/u))
    .map((selector) => selector.replace(/\s+/gu, " ").trim());
}

/** The variables of :root outside media queries. */
function variablesOf(css: string): Map<string, string> {
  return new Map(
    [...css.matchAll(/^ {2}(--[\w-]+):\s*([^;]+);/gmu)].map(([, name = "", value = ""]) => [
      name,
      value.trim(),
    ]),
  );
}

test("the text has at most eight sizes and four weights, none smaller than 13 px", async () => {
  const { css } = await readSheet(path.join(STYLES, "course-look.css"));
  const variables = variablesOf(css);
  const valuesOf = (prefix: string): string[] =>
    [...variables].filter(([name]) => name.startsWith(prefix)).map(([, value]) => value);
  const sizes = valuesOf("--course-size-").map((value) => Number.parseFloat(value) * 16);
  assert.ok(sizes.length > 0 && sizes.length <= 8, String(sizes));
  assert.ok(Math.min(...sizes) >= 13, String(sizes));
  assert.ok(new Set(valuesOf("--course-weight-")).size <= 4);
  assert.ok(valuesOf("--course-text-").every((value) => value.startsWith("var(--course-size-")));
});

async function warningsFor(declaration: string, file: string): Promise<string[]> {
  const { results } = await stylelint.lint({
    code: `.sample {\n  ${declaration}\n}\n`,
    codeFilename: file,
    cwd: REPOSITORY,
  });
  return results.flatMap(({ warnings }) => warnings.map(({ rule }) => rule));
}

test("stylelint rejects a size or a weight written as a value", async () => {
  const files = [path.join(STYLES, "sample.css"), BRIEFING];
  const literals = [
    "font-size: 14px;",
    "font-size: 0.9em;",
    "font-weight: 650;",
    "font: 14px serif;",
  ];
  for (const file of files) {
    for (const declaration of literals)
      assert.deepEqual(
        await warningsFor(declaration, file),
        ["declaration-property-value-allowed-list"],
        declaration,
      );
    assert.deepEqual(await warningsFor("font-size: var(--course-text-small);", file), []);
  }
});

const BREAKPOINTS = ["480px", "760px", "1120px"];

test("the pages and their scripts have three breakpoints", async () => {
  const scripts = [
    ...(await filesIn(path.join(subjectRoot, "site/browser"), ".browser.ts")),
    path.join(COURSE_TOOLS, "code-scroll.browser.ts"),
  ];
  const sheets = [...(await siteSheets()), await readSheet(BRIEFING)];
  const styled = sheets.flatMap(({ css }) => css.match(/@media[^{]+/gu) ?? []);
  const scripted = (await Promise.all(scripts.map(readSheet))).flatMap(
    ({ css }) => css.match(/\((?:min-|max-)?width[^)]*\)/gu) ?? [],
  );
  const used = [...styled, ...scripted].flatMap((query) => query.match(/\d[\d.]*[a-z]+/gu) ?? []);
  assert.deepEqual(new Set(used), new Set(BREAKPOINTS));
});

test("everything below the header is counted from its height", async () => {
  const sheets = await siteSheets();
  const reserves = sheets.flatMap(({ css }) => css.match(/--course-nav-reserve:[^;]+;/gu) ?? []);
  assert.deepEqual(reserves, [
    "--course-nav-reserve: calc(var(--course-header-height) + var(--course-space-6));",
    // On a phone the header scrolls away with the page, so nothing stands below it.
    "--course-nav-reserve: var(--course-space-4);",
  ]);
  const places = sheets
    .flatMap(({ css }) => [
      ...css.matchAll(/([^{}]+)\{([^{}]*position: (?:sticky|fixed)[^{}]*)\}/gu),
    ])
    .filter(([, selector = ""]) => !/skip-link|course-top/u.test(selector))
    .map(([, , body = ""]) => /[^-]top: ([^;]+);/u.exec(body)?.[1]);
  assert.ok(places.length > 0);
  for (const top of places)
    assert.match(top ?? "", /^var\(--course-(?:header-height|nav-reserve)\)$/u);
});

const CHANNEL_WEIGHTS = [0.2126, 0.7152, 0.0722];

function luminance(color: string): number {
  const long = color.length === 4 ? color.replace(/[\da-f]/gu, "$&$&") : color;
  return CHANNEL_WEIGHTS.reduce((sum, weight, index) => {
    const channel = Number.parseInt(long.slice(1 + index * 2, 3 + index * 2), 16) / 255;
    return (
      sum + weight * (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
    );
  }, 0);
}

function contrast(one: string, other: string): number {
  const [dark = 0, light = 0] = [luminance(one), luminance(other)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

/** The color behind a name, through the names it refers to. */
async function colors(): Promise<(name: string) => string> {
  const shared = await readSheet(path.join(COURSE_TOOLS, "course-variables.css"));
  const own = await readSheet(path.join(STYLES, "course-look.css"));
  const variables = new Map([...variablesOf(shared.css), ...variablesOf(own.css)]);
  const resolve = (name: string): string => {
    const value = variables.get(name);
    assert.ok(value, name);
    const next = /^var\((--[\w-]+)\)$/u.exec(value)?.[1];
    return next === undefined ? value : resolve(next);
  };
  return resolve;
}

test("borders of controls, links and fills are seen on every surface", async () => {
  const color = await colors();
  const surfaces = ["page-bg", "surface", "surface-subtle", "accent-soft"].map((name) =>
    color(`--course-${name}`),
  );
  for (const surface of surfaces) {
    assert.ok(contrast(color("--course-control-line"), surface) >= 3, `border on ${surface}`);
    assert.ok(contrast(color("--course-fill"), surface) >= 3, `fill on ${surface}`);
    assert.ok(contrast(color("--course-focus"), surface) >= 3, `focus on ${surface}`);
    assert.ok(contrast(color("--course-link"), surface) >= 4.5, `link on ${surface}`);
    assert.ok(contrast(color("--course-muted"), surface) >= 4.5, `muted text on ${surface}`);
  }
  for (const fill of ["--course-fill", "--course-fill-hover"])
    assert.ok(contrast(color("--course-on-fill"), color(fill)) >= 4.5, fill);
});

test("a link and a fill are different variables, and a rule uses each for its own", async () => {
  for (const { name, css } of await siteSheets()) {
    assert.doesNotMatch(css, /[{;\s]color: var\(--course-fill/u, name);
    assert.doesNotMatch(css, /background: var\(--course-link/u, name);
    const outside = css.replace(/:root\s*\{[^}]*\}/gu, "");
    assert.doesNotMatch(outside, /var\(--course-green/u, `${name}: a color without its role`);
  }
});

/** Class names and element names of a selector; what an attribute or a state says is left out. */
function namesOf(selector: string): { classes: string[]; elements: string[] } {
  const plain = selector.replace(/\[[^\]]*\]/gu, "").replace(/::?[a-z-]+/gu, " ");
  return {
    classes: [...plain.matchAll(/\.([\w-]+)/gu)].map((match) => at(match, 1)),
    elements: [...plain.matchAll(/(?<![\w.#-])[a-z][a-z\d]*/gu)].map((match) => match[0]),
  };
}

interface Markup {
  html: string;
  scripts: string;
}

function missingNames({ css }: Sheet, { html, scripts }: Markup): string[] {
  const classes = new Set(
    [...html.matchAll(/class="([^"]+)"/gu)].flatMap(([, value = ""]) => value.split(/\s+/u)),
  );
  const elements = new Set([...html.matchAll(/<([a-z][a-z\d]*)/gu)].map((match) => at(match, 1)));
  return selectorsOf(css).flatMap((selector) => {
    const names = namesOf(selector);
    return [
      ...names.classes.filter((name) => !classes.has(name) && !scripts.includes(`"${name}"`)),
      ...names.elements.filter((name) => !elements.has(name)),
    ];
  });
}

async function textOfFiles(files: readonly string[]): Promise<string> {
  return (await Promise.all(files.map((file) => fs.readFile(file, "utf8")))).join("\n");
}

test("every rule is for a class and an element that the pages have", async () => {
  const shared = path.join(COURSE_TOOLS, "code-scroll.browser.ts");
  const guide = {
    html: [...(await builtPages()).values()].join("\n"),
    scripts: await textOfFiles([
      ...(await filesIn(path.join(subjectRoot, "site/browser"), ".ts")),
      shared,
    ]),
  };
  const learning = {
    html: await textOfFiles(await filesIn(LEARNING, ".html")),
    scripts: await textOfFiles([...(await filesIn(LEARNING, ".browser.ts")), shared]),
  };
  for (const sheet of [...(await siteSheets()), await readSheet(BRIEFING)])
    assert.deepEqual(missingNames(sheet, guide), [], sheet.name);
  for (const file of [
    path.join(COURSE_TOOLS, "course-look.css"),
    path.join(LEARNING, "course.css"),
  ])
    assert.deepEqual(missingNames(await readSheet(file), learning), [], file);
});

test("a selector has its rules in one stylesheet of the guide", async () => {
  const places = new Map<string, Set<string>>();
  for (const { name, css } of await siteSheets()) {
    for (const selector of selectorsOf(css))
      places.set(selector, (places.get(selector) ?? new Set()).add(name));
  }
  const shared = [...places].filter(([selector, names]) => selector !== ":root" && names.size > 1);
  assert.deepEqual(shared, []);
});
