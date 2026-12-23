// Tests the pages of the guide as they are published: the menu, one scene on a stage, the amount and the width of words.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { linksIn, targetOf, textOf } from "../built-pages.ts";
import { at } from "../checked.ts";
import { guidePages } from "./guide-pages.ts";
import { stageAt, type StageId, stageOutput, stages } from "./stages.ts";

const pages = new Map(guidePages().map(({ output, html }) => [output, html]));
const stageOutputs = stages.map(({ id }) => stageOutput(id));

function pageOf(output: string): string {
  const html = pages.get(output);
  assert.ok(html !== undefined, output);
  return html;
}

/** The part of a page between two tags; pages of the guide have each of them once. */
function inside(html: string, tag: "main" | "header"): string {
  return at(html.split(new RegExp(`</?${tag}[^>]*>`, "u")), 1);
}

/** The closed steps 4 to 6 of the installation: nobody has run them, so they have a limit of their own. */
const CLOSED_STEP =
  /<li><details><summary>[^<]*<\/summary><div id="step-[\s\S]*?<\/details><\/li>/gu;

/** The closed task for the AI under a scene: it has a limit of its own. */
const TASK = /<details class="ai-task">[\s\S]*?<\/details>/gu;

/** Texts of the blocks of <main> a reader sees: no line of stages, names of rows, note of a drawing, code or
 * name of a terminal. */
function blocksOf(html: string): string[] {
  return inside(html, "main")
    .replace(/<nav[\s\S]*?<\/nav>/gu, "")
    .replace(TASK, "")
    .replace(/<p class="drawing-note">[\s\S]*?<\/p>/gu, "")
    .replace(/(<div class="commands"[^>]*>)<p>[^<]*<\/p>/gu, "$1")
    .replace(/<(\w+) class="hidden-text">[^<]*<\/\1>/gu, "")
    .replace(/<pre[\s\S]*?<\/pre>/gu, "")
    .replace(/<div class="rows"[\s\S]*?<\/div>/gu, "")
    .replace(/<dt class="row-name">[^<]*<\/dt>/gu, "")
    .split(/<\/?(?:h1|h2|h3|p|li|dt|dd|div|small|span|b|br|a|tr|th|td)\b[^>]*>/u)
    .map(textOf)
    .filter((text) => text !== "");
}

function wordsOf(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{N}]+(?:[.,:-][\p{L}\p{N}]+)*/gu) ?? [];
}

test("the guide has the process, seven stages, the installation and the sources", () => {
  assert.deepEqual(
    [...pages.keys()],
    ["index.html", ...stageOutputs, "start.html", "sources.html"],
  );
});

test("the menu has three items and marks the one a page belongs to", () => {
  for (const [output, html] of pages) {
    const items = linksIn(at(inside(html, "header").split("<nav"), 1));
    assert.deepEqual(
      items.map(({ text }) => text),
      ["Процесс", "Установка на Mac", "Источники"],
      output,
    );
    const current = items.filter(({ tag }) => tag.includes("aria-current"));
    const expected = output.startsWith("process/") ? "index.html" : output;
    assert.deepEqual(
      current.map(({ href }) => targetOf(output, href)?.output),
      [expected],
      output,
    );
  }
});

test("a stage has one scene of three parts, one result and one way on", () => {
  const following = [...stageOutputs.slice(1), "start.html"];
  for (const [index, output] of stageOutputs.entries()) {
    const html = pageOf(output);
    assert.equal(html.split('<ol class="scene"').length, 2, output);
    assert.equal(html.split('<li class="arrow"').length, 3, output);
    assert.equal(html.split('<section class="result"').length, 2, output);
    const next = linksIn(html).filter(({ tag }) => tag.includes('class="button"'));
    assert.equal(next.length, 1, output);
    assert.match(at(next, 0).text, /^Дальше: /u);
    assert.equal(targetOf(output, at(next, 0).href)?.output, following[index]);
  }
});

test("a stage names the stages beside it for a phone", () => {
  for (const [index, output] of stageOutputs.entries()) {
    const line = at(pageOf(output).split('<p class="neighbors">'), 1).split("</p>");
    assert.deepEqual(
      linksIn(at(line, 0)).map(({ href, text }) => [targetOf(output, href)?.output, text]),
      [index - 1, index + 1]
        .filter((beside) => beside in stages)
        .map((beside) => [stageOutputs[beside], stages[beside]?.title]),
      output,
    );
  }
});

test("the home page says before the picture that the seven stages are ours", () => {
  const [before = "", after = ""] = pageOf("index.html").split('<ol class="stages">');
  assert.match(before, /<p class="lead"><a href="sources\.html#std709">[^<]*не нашли<\/a>/u);
  assert.doesNotMatch(after, /#std709|стандарт/u);
});

test("four stages have one closed task for the AI under the scene, with a script for its copy button", () => {
  const withTask: readonly StageId[] = ["requirements", "code", "review", "tests"];
  for (const { id } of stages) {
    const html = pageOf(stageOutput(id));
    const expected = withTask.includes(id) ? 1 : 0;
    assert.equal((html.match(TASK) ?? []).length, expected, id);
    assert.equal(html.split('<script src="../page-controls.js" defer>').length - 1, expected, id);
    if (expected === 1)
      assert.match(
        html,
        /<section class="result">[\s\S]*<details class="ai-task"><summary>Задание для ИИ<\/summary><div id="ai-task"><div data-copy>[\s\S]*<p class="next">/u,
      );
  }
});

/** The tasks for the AI by the page they stand on. */
function tasks(): Map<string, string> {
  return new Map(
    [...pages].flatMap(([output, html]) =>
      [...html.matchAll(TASK)].map(([task]) => [
        output,
        textOf(task.replace(/<wbr>|<\/?span[^>]*>/gu, "").replaceAll("<", " <")),
      ]),
    ),
  );
}

test("a task for the AI keeps to 80 words and says what is given, what to return and what not to do", () => {
  const TASK_LIMIT = 80;
  for (const [output, text] of tasks()) {
    const words = wordsOf(text).length;
    assert.ok(words <= TASK_LIMIT, `${output}: ${String(words)} words`);
    assert.match(text, /не прогоняли в Напарнике.*Дано: .*Верни: .*Нельзя: /u, output);
  }
});

test("a task for the AI asks only for what the tool can do", () => {
  const taskOf = (id: StageId): string => tasks().get(stageOutput(id)) ?? "";
  assert.match(taskOf("requirements"), /файл \(TXT, MD или картинка\)/u);
  assert.match(taskOf("tests"), /Нельзя: .*запускать тест.*Запустит человек/u);
  for (const text of tasks().values()) assert.doesNotMatch(text, /DOCX|PDF|XLSX/iu);
});

test("a task for the AI uses the names of the example", () => {
  const example = ["common-module.bsl", "form-module.bsl"]
    .map((file) =>
      readFileSync(new URL(`../../../../examples/order-address/${file}`, import.meta.url), "utf8"),
    )
    .join("\n");
  const names = [...tasks().values()].flatMap(
    (text) => text.match(/\p{Lu}\p{Ll}+(?:\p{Lu}\p{Ll}+)+/gu) ?? [],
  );
  const own = names.filter((name) => /^\p{Script=Cyrillic}+$/u.test(name));
  assert.ok(own.length > 0);
  assert.deepEqual(
    own.filter((name) => !example.includes(name)),
    [],
  );
});

test("the home page shows the three ways back, each as long as the number of stages it passes", () => {
  const shown = [
    ...pageOf("index.html").matchAll(
      /<li id="stage-(\w+)">(?:(?!<\/li>)[\s\S])*<p class="stage-back back-(\d)">([\s\S]*?)<\/p>/gu,
    ),
  ].map(([, id, far, text = ""]) => [id, Number(far), textOf(text)]);
  assert.deepEqual(shown, [
    ["review", 1, "Ошибка, снова этап: Код"],
    ["tests", 2, "Ошибка, снова этап: Код"],
    ["support", 6, "Заявка, снова этап: Требования"],
  ]);
  for (const { id, back } of stages.filter((stage) => stage.back !== undefined))
    assert.ok(back && stages.indexOf(stageAt(back.to)) < stages.indexOf(stageAt(id)), id);
});

test("every way back has its arrow in the styles", () => {
  const css = readFileSync(new URL("styles/guide.css", import.meta.url), "utf8");
  for (const [, far = ""] of pageOf("index.html").matchAll(/class="stage-back back-(\d)"/gu))
    assert.match(css, new RegExp(`\\.back-${far} \\{\\s*--far: ${far};`, "u"));
});

test("the delivery says where 1C keeps its changes: in the storage or in Git", () => {
  const text = textOf(pageOf(stageOutput("delivery")));
  assert.match(text, /Правка в Git.*хранилище \(Конфигуратор\) или в Git \(EDT\)/u);
});

test("the estimate of the speed says that it is one company, and how many of its tasks were code", () => {
  assert.match(
    textOf(pageOf("sources.html")),
    /×6,8: одна компания, 12 задач внедрения, с кодом из них две\. Часы с ИИ замерены, ручные оценили/u,
  );
  assert.match(textOf(pageOf("index.html")), /ИИ: 23\u00A0ч вместо 156 \(оценка\)/u);
});

test("the review shows only the lines around the mistake", () => {
  const codes = [...pageOf(stageOutput("review")).matchAll(/<pre class="bsl"[\s\S]*?<\/pre>/gu)];
  assert.deepEqual(
    codes.map(([html]) => textOf(html)),
    Array.from({ length: 2 }, (_value, index) =>
      [
        "// …",
        "Сообщение.Сообщить();",
        `Отказ = Истина;${index === 0 ? ": строка с ошибкой" : ""}`,
      ].join(" "),
    ),
  );
});

test("the home page leads to every stage and starts with the first one", () => {
  const links = linksIn(pageOf("index.html"));
  for (const output of stageOutputs)
    assert.ok(
      links.some(({ href }) => href === output),
      output,
    );
  const button = links.filter(({ tag }) => tag.includes('class="button"'));
  assert.deepEqual(
    button.map(({ href, text }) => [href, text]),
    [[stageOutputs[0], "Начать с требований"]],
  );
});

interface Opened {
  link: string;
  output: string;
  id: string;
}

/** The links of all pages that stay on the site. */
function ownLinks(): Opened[] {
  return [...pages].flatMap(([output, html]) =>
    linksIn(html).flatMap(({ href }) => {
      const target = targetOf(output, href);
      return target === undefined ? [] : [{ link: `${output}: ${href}`, ...target }];
    }),
  );
}

test("a link inside the guide opens a page and a place that exist", () => {
  const links = ownLinks();
  assert.ok(links.length > 0);
  for (const { link, output, id } of links)
    assert.ok(id === "" || pageOf(output).includes(` id="${id}"`), link);
});

test("a page keeps to its number of words", () => {
  const limits = new Map([
    ["index.html", 170],
    ["start.html", 450],
    ["sources.html", 350],
  ]);
  const STAGE_LIMIT = 110;
  const CLOSED_LIMIT = 120;
  const count = (html: string): number => wordsOf(blocksOf(html).join(" ")).length;
  const closed = pageOf("start.html").match(CLOSED_STEP) ?? [];
  assert.equal(closed.length, 3);
  const closedWords = count(`<main>${closed.join("")}</main>`);
  assert.ok(closedWords <= CLOSED_LIMIT, `closed steps: ${String(closedWords)} words`);
  for (const [output, html] of pages) {
    const words = count(html.replace(CLOSED_STEP, ""));
    const limit = limits.get(output) ?? STAGE_LIMIT;
    assert.ok(words <= limit, `${output}: ${String(words)} words of ${String(limit)}`);
  }
});

test("a word fits its box on the home page and on a phone with large text", () => {
  // A cell of the home page is 128 px wide from 75rem on, a bubble on a phone of 320 px with text of 160 % holds 15 letters.
  const LONGEST = 15;
  for (const [output, html] of pages) {
    // A long name of the configuration may end where the page allows it.
    const long = blocksOf(html.replaceAll("<wbr>", " "))
      .flatMap((text) => text.split(/[\s/-]+/u))
      .filter((word) => word.length > LONGEST);
    assert.deepEqual(long, [], output);
  }
});

const PHRASE = 4;

/** Every run of four words inside one block of a page. */
function phrasesOf(html: string): Set<string> {
  const runs = blocksOf(html)
    .map(wordsOf)
    .flatMap((words) => words.map((_word, start) => words.slice(start, start + PHRASE)));
  return new Set(runs.filter((run) => run.length === PHRASE).map((run) => run.join(" ")));
}

test("a phrase stands on one page only", () => {
  const found = [...pages].flatMap(([output, html]) =>
    [...phrasesOf(html)].map((phrase) => ({ output, phrase })),
  );
  const repeated = [...Map.groupBy(found, ({ phrase }) => phrase)]
    .filter(([, places]) => places.length > 1)
    .map(([phrase, places]) => `${phrase}: ${places.map(({ output }) => output).join(", ")}`);
  assert.deepEqual(repeated, []);
});

test("a drawn window of 1C is called a drawing once on its page", () => {
  for (const [output, html] of pages) {
    const notes = html.split('class="drawing-note"').length - 1;
    assert.equal(notes, html.includes('class="onec"') ? 1 : 0, output);
  }
});
