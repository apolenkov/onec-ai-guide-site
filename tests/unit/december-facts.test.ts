// Guards of the facts checked on 23 December 2026: the built pages and the sources must keep them.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

const ROOT = path.resolve(import.meta.dirname, "..", "..");

const read = (file: string) => readFile(path.join(ROOT, file), "utf8");

/** The text of a piece of HTML: no soft hyphens, no tags, single spaces. */
const textOf = (html: string) =>
  html
    .replaceAll("\u00AD", "")
    .replace(/<[^>]+>/gu, " ")
    .replace(/\s+/gu, " ");

/** The text of every page of a chapter: name.html and name-02.html, name-03.html and so on. */
async function chapter(name: string): Promise<string> {
  const pages = (await readdir(path.join(ROOT, "docs")))
    .filter((file) => file === `${name}.html` || file.replace(/-\d{2}\.html$/u, "") === name)
    .sort((left, right) => left.localeCompare(right));
  const html = await Promise.all(pages.map((page) => read(`docs/${page}`)));
  return textOf(html.join(" "));
}

function assertAll(text: string, facts: readonly string[]): void {
  for (const fact of facts) assert.ok(text.includes(fact), fact);
}

test("the guide knows the new PRISM bank and keeps the two banks apart", async () => {
  const tools = await chapter("tools");
  assert.doesNotMatch(tools, /готовят новый набор/u);
  assert.match(tools, /Баллы двух банков не сравнивайте/u);
  assertAll(await chapter("evidence"), ["PRISM-1.1", "8.5.4.2072", "90,4 % (47/52)"]);
});

test("the December run shows three tools and warns about the number of tasks", async () => {
  const evidence = await chapter("evidence");
  assertAll(evidence, ["26/35 8,62", "28/35 8,48", "23/35 8,18", "Задач только 35"]);
});

test("the law note gives both dates and does not call the limit a current ban", async () => {
  const decision = await chapter("decision");
  assertAll(decision, ["С 1 марта 2027 года", "до 1 сентября 2032 года", "Это не запрет сейчас"]);
  assert.match(decision, /после 1 февраля 2027 года 1С пока не объявила/u);
});

test("the tool catalogue says what each MCP tool changes and which EDT is a candidate", async () => {
  const tools = await chapter("tools");
  assertAll(tools, ["Что меняет в базе", "mcp-1c", "1C MCP Toolkit", "EDT-MCP", "rlm-tools-bsl"]);
  assertAll(tools, ["Что проверить человеку", "Релиз-кандидат", "8.3.27.2315"]);
});

test("the reader meets the DORA change and the UNF assistant", async () => {
  const background = textOf(await read("docs/ai-dlc/04-background.html"));
  assert.match(background, /Ежегодный опрос DORA прекращен/u);
  assertAll(await chapter("business-cases"), [
    "3.0.15",
    "только у пользователей с полными правами",
  ]);
});

/** Words of a Markdown block as a reader counts them: a link counts by its label. */
function wordCount(block: string): number {
  const text = block.replace(/\]\([^)]*\)/gu, "]");
  return text.split(/\s+/u).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

/** Paragraphs and list items; tables, headings and reference definitions are not paragraphs. */
function paragraphs(markdown: string): string[] {
  return markdown
    .split(/\n\s*\n|\n(?=[-*] |\d+\. )/u)
    .filter((block) => !/^\s*(?:\||#|\[[^\]]+\]:|<)/u.test(block));
}

test("three chapters keep paragraphs within 70 words and carry no editor notes", async () => {
  const sources = [
    "astra-platform/astra-platform.md",
    "business-cases/business-cases.md",
    "evidence/evidence.md",
    "evidence/evidence-mcp-and-enterprise-cases.md",
  ];
  for (const source of sources) {
    const text = await read(`courses/ai-sdlc/docs/${source}`);
    const long = paragraphs(text).filter((block) => wordCount(block) > 70);
    assert.deepEqual(long, [], source);
    assert.doesNotMatch(text, /не открылась|для этого комплекта/u, source);
  }
});
