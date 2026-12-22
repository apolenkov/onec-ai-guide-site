// Guards of statements the texts repeat: numbers, terms of the API, link labels and check lists.

import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { fillData } from "../slides/data-tokens.ts";
import { buildPages } from "./build.ts";
import { chapters } from "./build-config.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const built = buildPages(ROOT);
const POLICY = "https://www.anthropic.com/legal/supported-regions";

async function pageHtml(output: string): Promise<string> {
  const page = (await built).find((item) => item.output === output);
  assert.ok(page, output);
  return page.html;
}

const source = (file: string) => fs.readFile(path.join(ROOT, file), "utf8");

/** The text of a piece of HTML: no tags, single spaces. */
const textOf = (html: string) =>
  html
    .replace(/<[^>]+>/gu, "")
    .replace(/\s+/gu, " ")
    .trim();

function linksOf(html: string): { href: string; label: string }[] {
  return [...html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a\s*>/gu)].map(
    ([, href = "", label = ""]) => ({ href, label: textOf(label) }),
  );
}

test("no page shows the raw brackets of a check list", async () => {
  for (const { output, html } of await built) {
    const prose = html.replace(/<(pre|code|script)\b[\s\S]*?<\/\1>/gu, "");
    assert.doesNotMatch(prose, /\[[ xX]\]/u, output);
  }
});

test("the stage map and the ADP chapter show four check items each", async () => {
  const adp = (await built).filter(({ output }) => output.startsWith("docs/astra-platform"));
  const pages = [await pageHtml("templates/stage-map.html"), adp.map(({ html }) => html).join("")];
  for (const html of pages) assert.equal(html.match(/<li class="check-item">/gu)?.length, 4);
});

test("the note about 12 tasks gives both numbers, says which is an estimate and what is left out", async () => {
  const note = /<aside aria-label="Опыт интегратора">([\s\S]*?)<\/aside>/u.exec(
    await pageHtml("docs/team-patterns.html"),
  )?.[1];
  const text = textOf(note ?? "");
  const facts = fillData(
    [
      "{{cases.integrator.tasks}} задач внедрения заняли {{cases.integrator.hoursWithAi}} ч",
      "эксперты оценили в {{cases.integrator.hoursManual}} ч",
      "Постановку и проверку отдельно не учитывали",
    ].join("\n"),
  ).split("\n");
  for (const fact of facts) assert.ok(text.includes(fact), `${fact}: ${text}`);
});

test("variant A sends fragments of BSL only with a separate permission", async () => {
  const pages = (await built).filter(({ output }) => output.startsWith("docs/decision"));
  const blocks = pages
    .flatMap(({ html }) => html.match(/<(tr|p|li)\b[\s\S]*?<\/\1>/gu) ?? [])
    .map(textOf)
    .filter((text) => /^А(?:\.| —).*BSL/u.test(text));
  assert.equal(blocks.length, 2);
  for (const text of blocks)
    assert.match(text, /фрагменты BSL[^.;]* только при отдельном разрешении/iu);
});

test("the row about 1C:Naparnik in EDT has no remark about a server", async () => {
  const rows = (await source("docs/tools/tools.md")).split("\n");
  const row = rows.find((line) => line.startsWith("| Исследовать метаданные"));
  assert.match(row ?? "", /1С:Напарник.*в EDT/u);
  assert.doesNotMatch(row ?? "", /[Сс]ервер/u);
});

test("the link about starting the records opens the numbered steps", async () => {
  const link = linksOf(await pageHtml("docs/measurement-02.html")).find(
    ({ label }) => label === "Как начать вести учет",
  );
  const [output = "", id = ""] = (link?.href ?? "").split("#");
  const html = await pageHtml(`docs/${output}`);
  const start = html.indexOf(`id="${decodeURIComponent(id)}"`);
  assert.ok(id && start >= 0, `no section: ${link?.href ?? "no link"}`);
  assert.match(html.slice(start), /^[^>]*>[^<]*<\/h3>\s*<ol>/u);
});

test("the comparison rule links its standard and the returns have a definition", async () => {
  const labels = linksOf(await pageHtml("docs/measurement.html"));
  const rule = labels.find(({ label }) => label.includes("стандарте разработки 1С и ИИ"));
  assert.match(rule?.href ?? "", /\/transition\/07-transition\.md#/u);
  const row = /<td>Возвраты<\/td>[\s\S]*?<\/tr>/u.exec(await pageHtml("docs/measurement-02.html"));
  assert.match(textOf(row?.[0] ?? ""), /возвратом из ревью или с приемки.*из истории статусов/u);
});

test("five places say the same about EDT for the API", async () => {
  const places = [
    "docs/decision/decision.md",
    "docs/sdlc-standard/README.md",
    "docs/sdlc-standard/ai-layer/06-ai-layer-services-and-configs.md",
    "docs/sdlc-standard/sources/09-sources.md",
    "slides/sdlc-standard-and-ai/slides-2.browser.ts",
  ];
  for (const file of places) {
    const text = await source(file);
    assert.match(text, /EDT для API технически не нужен.*относится ли.*открытый вопрос/iu, file);
    assert.doesNotMatch(text, /EDT не требуется|API без EDT,? (?:не|сначала|уточняют)/u, file);
  }
});

test("a link named like a chapter opens that chapter", async () => {
  const outputs = new Map(chapters.map(([, output, title]) => [title, output]));
  const firstPage = (output: string, href: string) =>
    new URL(href, `file:///${output}`).pathname.slice(1).replace(/-\d{2}\.html$/u, ".html");
  const wrong = (await built).flatMap(({ output, html }) =>
    linksOf(html)
      .filter(({ label }) => outputs.has(label))
      .filter(({ href, label }) => firstPage(output, href) !== outputs.get(label))
      .map(({ href, label }) => `${output}: «${label}» opens ${href}`),
  );
  assert.deepEqual(wrong, []);
});

test("the Supported Regions Policy has its own address", async () => {
  const links = linksOf(await pageHtml("docs/tools.html"));
  const policy = links.filter(({ label }) => label.includes("Supported Regions Policy"));
  assert.deepEqual(
    policy.map(({ href }) => href),
    [POLICY],
  );
  assert.ok(links.every(({ href }) => !href.includes("supported-countries")));
});
