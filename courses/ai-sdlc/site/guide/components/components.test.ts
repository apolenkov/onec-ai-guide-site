// Tests the components the pages of the guide are made of.

import assert from "node:assert/strict";
import { test } from "node:test";

import { stageAt } from "../stages.ts";
import { bslCode, commandRun, terminal } from "./code.ts";
import {
  checkList,
  objectTree,
  options,
  papers,
  routes,
  source,
  steps,
  terms,
  toolTable,
} from "./lists.ts";
import { pilot, places, wire } from "./net.ts";
import { onecWindow } from "./onec-window.ts";
import { type Scene, sceneHtml } from "./scene.ts";
import { bubble } from "./speech.ts";
import { timeline, ways } from "./ways.ts";

/** A scene with nothing but the lines of its result. */
function sceneOf(items: Scene["result"]["items"]): Scene {
  return {
    before: { who: "A", picture: "" },
    ai: "",
    decision: { picture: "" },
    result: { title: "R", items },
  };
}

test("a component escapes the text it is given", () => {
  for (const html of [
    bubble("a < b"),
    terminal([["output", "a < b"]]),
    papers(["a < b"]),
    objectTree([{ name: "a < b" }]),
    onecWindow({ title: "a < b" }),
  ])
    assert.match(html, /a &lt; b/u);
});

test("the window of 1C shows an unfilled field, the answer of the program and nothing it was not given", () => {
  const html = onecWindow({
    title: "Заказ",
    commands: ["Провести", "Записать"],
    done: "Проведен",
    fields: [
      ["Клиент", "Ромашка"],
      ["Адрес", ""],
    ],
    warning: "Адрес не заполнен",
    question: { text: "Провести?", answers: ["Да", "Нет"] },
  });
  assert.match(html, /<span class="main">Провести<\/span><span>Записать<\/span>/u);
  assert.match(html, /<dt>Адрес<\/dt><dd class="empty">/u);
  assert.match(html, /class="onec-question"><p>Провести\?/u);
  assert.match(html, /class="onec-warning"/u);
  assert.equal(
    onecWindow({ title: "Заказ" }),
    '<div class="onec"><p class="onec-title">Заказ</p></div>',
  );
});

test("code marks the changed lines and refuses a mark for a line it does not have", () => {
  const title = "Модуль объекта";
  const code = "Если Пусто Тогда\n  Отказ = Истина;\n  Сообщить(1);\nКонецЕсли;";
  const html = bslCode({ title, code, removed: ["Отказ = Истина;"], added: ["Сообщить(1);"] });
  assert.match(html, /class="ln d1"> {2}<del>Отказ = <wbr><span class="k">Истина<\/span>;<\/del>/u);
  assert.match(html, / {2}<ins>Сообщить\(<wbr>1\);<\/ins>/u);
  assert.match(
    bslCode({ title, code, marked: ["КонецЕсли;"] }),
    /<mark><span class="k">КонецЕсли/u,
  );
  assert.throws(() => bslCode({ title, code, added: ["Нет такой"] }), /has no line "Нет такой"/u);
});

test("code loses the indentation all its lines share, and keeps the one between them", () => {
  const html = bslCode({ title: "t", code: "\n\tА();\n\tЕсли Б Тогда\n\t\tВ();\n\tКонецЕсли;\n" });
  const lines = [...html.matchAll(/class="ln d(\d)">(\t*)/gu)].map(([, depth, tabs]) => [
    depth,
    tabs,
  ]);
  assert.deepEqual(lines, [
    ["0", ""],
    ["0", ""],
    ["1", "\t"],
    ["0", ""],
  ]);
});

test("a check that was not made says so in the result of a stage", () => {
  const scene = sceneOf([
    { text: "a", done: true },
    { text: "b", done: false },
  ]);
  const html = sceneHtml(stageAt("code"), scene);
  assert.match(html, /class="done"[\s\S]*: сделано[\s\S]*class="todo"[\s\S]*: не сделано/u);
});

test("the work of the team has no color of 1C, and the words of a scene stand before the decision", () => {
  const scene = sceneOf(["a", { text: "b", team: true }]);
  assert.match(sceneHtml(stageAt("code"), scene), /<li>a<\/li><li class="team">b<\/li>/u);
  assert.match(
    sceneHtml(stageAt("code"), { ...scene, words: "w" }),
    /<li class="scene-words">w<\/li><li class="arrow"(?:(?!<li>).)*<li>(?:(?!<li>).)*<\/li><\/ol>/u,
  );
});

test("lists keep their order and name the outcome in words", () => {
  const checks = checkList([
    ["ok", "Адрес есть"],
    ["fail", "Адреса нет"],
  ]);
  assert.match(checks, /class="ok"[\s\S]*: да[\s\S]*class="fail"[\s\S]*: нет/u);
  const variants = options([
    { title: "Первый", picture: "" },
    { title: "Второй", picture: "", chosen: "Решено" },
  ]);
  assert.equal(variants.split('class="chosen"').length, 2);
  const tree = objectTree([{ name: "Документы", children: [{ name: "Заказ", found: true }] }]);
  assert.match(
    tree,
    /<li>Документы<ul><li><mark>Заказ<span class="hidden-text">: нашел ИИ<\/span><\/mark>/u,
  );
  assert.match(
    objectTree([{ name: "ОбщиеМодули", typescript: "utils.ts" }]),
    /Общие<wbr>Модули <small>= utils\.ts</u,
  );
  assert.match(terms([["Записать", "черновик", "draft"]]), /<dd>черновик <small>= draft</u);
  assert.match(
    routes([{ who: "Все", stops: [{ step: 1 }, { step: 6, ai: true, unchecked: true }] }]),
    /<li><a href="#step-1">[\s\S]*<li class="route-ai route-unchecked"><a href="#step-6">/u,
  );
  assert.match(papers(["Заявка"], "ai"), /class="papers papers-ai"/u);
  assert.match(steps([{ icon: "check", title: "Готово", content: "<p>1</p>" }]), /<h2>Готово/u);
  assert.match(
    steps([{ icon: "check", title: "Готово", content: "" }], { inPart: true }),
    /<h3>Готово/u,
  );
});

test("a source has its place and its links", () => {
  const html = source({
    id: "tool",
    title: "Tool",
    text: "Text",
    links: [["Page", "https://example.org/"]],
  });
  assert.match(html, /<section class="source" id="tool">/u);
  assert.match(html, /<a href="https:\/\/example\.org\/">Page<\/a>/u);
});

test("a cell of the table of tools carries the name of its column for a phone", () => {
  const html = toolTable(
    ["Tool", "Price", "Data"],
    [{ id: "t", name: "T", cells: [["Free", ["Page", "https://example.org/"]], ["Here"]] }],
  );
  assert.match(html, /<tr id="t"><th scope="row">T<\/th><td data-label="Price"><p>Free<\/p>/u);
  assert.match(html, /<td data-label="Data"><p>Here<\/p><\/td>/u);
});

test("commands to copy stand apart from the answer of the terminal", () => {
  const html = commandRun([
    ["command", "ls"],
    ["output", "file"],
  ]);
  const [typed = "", answer = ""] = html.split('class="arrow"');
  assert.match(typed, /data-copy><p>Терминал<\/p>[\s\S]*>ls</u);
  assert.doesNotMatch(typed, /file/u);
  assert.match(answer, /class="terminal"[\s\S]*>file</u);
});

test("a result that goes back to an earlier stage has an arrow to it", () => {
  const scene = sceneOf(["r"]);
  const support = stageAt("support");
  assert.doesNotMatch(sceneHtml(support, scene), /class="return"/u);
  assert.match(
    sceneHtml(support, { ...scene, returnsTo: "requirements" }),
    /class="result"[\s\S]*class="return"><a class="back" href="requirements\.html">[\s\S]*требования/u,
  );
});

test("a row of work and the first month keep their order and escape their words", () => {
  const row = ways([
    {
      icon: "box",
      now: "a < b",
      adds: [
        { icon: "tree", name: "one" },
        { icon: "ai", name: "two", ai: true },
      ],
      fresh: "new",
      same: "old",
    },
  ]);
  assert.match(row, /a &lt; b/u);
  assert.match(row, /chip-plain[\s\S]*way-plus[\s\S]*chip-ai/u);
  const month = timeline([{ title: "D", actions: [{ who: "A", does: "x < y", decides: true }] }]);
  assert.match(month, /<li class="decides">[\s\S]*x &lt; y/u);
});

test("the picture of the company names its arrows, marks an empty place and numbers the checks", () => {
  assert.match(wire("a-x", "a < b"), /<small>a &lt; b<\/small>/u);
  const mini = places([
    ["Empty", []],
    ["Full", ["EDT"]],
  ]);
  assert.match(mini, /<div><small>Empty<\/small><\/div><div class="mini-full">/u);
  assert.match(pilot("H", ["a", "b"]), />1<\/b>[\s\S]*>2<\/b>/u);
});
