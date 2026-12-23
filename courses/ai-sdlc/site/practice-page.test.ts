// What the practice page and the stage page show: the real texts, built.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { builtPages, linksIn, subjectRoot, textOf } from "./built-pages.ts";
import { practiceSteps } from "./course-pages.ts";

const pages = await builtPages();

function page(output: string): string {
  const html = pages.get(output);
  assert.ok(html, output);
  return html;
}

/** The code of the highlighted blocks as a reader copies it. */
function codeOf(html: string): string {
  return [...html.matchAll(/<pre class="bsl" tabindex="0"><code>([\s\S]*?)<\/code><\/pre>/gu)]
    .map(([, code = ""]) =>
      code
        .replace(/<[^>]+>/gu, "")
        .replaceAll("&quot;", '"')
        .replaceAll("&lt;", "<")
        .replaceAll("&amp;", "&"),
    )
    .join("\n");
}

test("the code of the example stands on the stage page, in the practice and in the chapter", async () => {
  const file = path.join(subjectRoot, "../../examples/order-address/common-module.bsl");
  const source = await fs.readFile(file, "utf8");
  const rule = /^Функция НужноПредупреждение[\s\S]*?^КонецФункции/mu.exec(source)?.[0];
  assert.ok(rule);
  for (const output of ["journey.html", "practice.html", "docs/pilot-02.html"]) {
    const code = codeOf(page(output));
    assert.ok(code.includes(rule), output);
    assert.match(code, /ЗаказыПокупателейКлиентСервер\.НужноПредупреждение\(/u, output);
  }
});

test("the four stages and the practice give a ready prompt from the chapter about the tasks", () => {
  const stages = page("journey.html").split('<details class="stage" ').slice(1);
  const withPrompt = stages.flatMap((stage) =>
    stage.includes('<figure class="prompt">') ? [/id="([^"]+)"/u.exec(stage)?.[1]] : [],
  );
  assert.deepEqual(withPrompt, ["requirements", "code", "review", "tests"]);
  assert.match(page("practice.html"), /<blockquote>Сопоставь изменение с примерами приемки\./u);
  assert.match(page("practice.html"), /<blockquote>Подготовь входные данные/u);
});

test("a step has one name on its tab, in its heading and in the link of the home page", () => {
  const practice = page("practice.html");
  const home = linksIn(page("index.html"));
  for (const [id, name] of Object.entries(practiceSteps)) {
    const tab = linksIn(practice).find(({ href }) => href === `#${id}`);
    assert.match(tab?.text ?? "", new RegExp(`^\\d${name}$`, "u"));
    assert.equal(home.find(({ href }) => href === `practice.html#${id}`)?.text, name);
    const panel = practice.slice(practice.indexOf(`data-step id="${id}"`));
    assert.equal(textOf(/<h2[^>]*>([\s\S]*?)<\/h2>/u.exec(panel)?.[1] ?? ""), name);
  }
});

test("each practice step leads to the next one and only the last one leads to a chapter", () => {
  const practice = page("practice.html");
  const buttons = linksIn(practice).filter(({ tag }) => tag.includes('class="course-button"'));
  assert.deepEqual(
    buttons.map(({ href, text }) => [href, text]),
    [
      ["#choice", "Дальше: Выбор инструмента"],
      ["#workflow", "Дальше: Путь задачи"],
      ["docs/sdlc-research.html?from=workflow", "Дальше: Своя заявка по семи этапам"],
    ],
  );
});

test("the last stage has no second main button beside the link to the next page", () => {
  const journey = page("journey.html");
  assert.doesNotMatch(journey, /class="course-button/u);
  assert.match(journey, /<span>Далее · Курс<\/span> Практика/u);
});

test("T4 and T5 are named where the stages mention them, and the decision is called a decision", () => {
  const journey = textOf(page("journey.html"));
  const mentions = journey.match(/T1-T5/gu) ?? [];
  assert.equal(mentions.length, 4);
  assert.equal(journey.match(/T4 \(права\) и T5 \(пробелы в адресе\)/gu)?.length, 4);
  assert.match(page("journey.html"), /<b>Решение заказчика<\/b>/u);
});

test("the help of AI is open text and the answers without a script are closed blocks", () => {
  const practice = page("practice.html");
  assert.match(practice, /<div class="demo-help">\s*<h3>Как здесь помогает ИИ<\/h3>/u);
  const fallback = /<div class="demo-fallback">[\s\S]*?<\/ol>/u.exec(practice)?.[0] ?? "";
  assert.equal(fallback.match(/<summary>Ответ<\/summary>/gu)?.length, 3);
});

test("the groups of situations and of stages have buttons that wait for a script", () => {
  assert.doesNotMatch(page("practice.html"), /name="team-situation"/u);
  for (const output of ["practice.html", "journey.html"]) {
    assert.match(page(output), /<div class="expand-all" [^>]*hidden>/u);
    assert.match(page(output), /<script defer src="page-controls\.js">/u);
  }
});
