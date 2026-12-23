// Tests the components the pages of the guide are made of.

import assert from "node:assert/strict";
import { test } from "node:test";

import { bslCode, terminal } from "./code.ts";
import { checkList, objectTree, options, papers, source, steps } from "./lists.ts";
import { onecWindow } from "./onec-window.ts";
import { bubble } from "./speech.ts";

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
  assert.match(html, /<del> {2}Отказ = <span class="k">Истина<\/span>;<\/del>/u);
  assert.match(html, /<ins> {2}Сообщить\(1\);<\/ins>/u);
  assert.throws(() => bslCode({ title, code, added: ["Нет такой"] }), /has no line "Нет такой"/u);
});

test("lists keep their order and name the outcome in words", () => {
  const checks = checkList([
    ["ok", "Адрес есть"],
    ["fail", "Адреса нет"],
  ]);
  assert.match(checks, /class="ok"[\s\S]*: прошла[\s\S]*class="fail"[\s\S]*: упала/u);
  const variants = options([
    { title: "Первый", picture: "" },
    { title: "Второй", picture: "", chosen: "Решено" },
  ]);
  assert.equal(variants.split('class="chosen"').length, 2);
  const tree = objectTree([{ name: "Документы", children: [{ name: "Заказ", found: true }] }]);
  assert.match(tree, /<li>Документы<ul><li><mark>Заказ<\/mark>/u);
  assert.match(papers(["Заявка"], "ai"), /class="papers papers-ai"/u);
  assert.match(steps([{ icon: "check", title: "Готово", content: "<p>1</p>" }]), /<h2>Готово/u);
});

test("a source has its place, its links and the day it was checked", () => {
  const html = source({
    id: "tool",
    title: "Tool",
    text: "Text",
    links: [["Page", "https://example.org/"]],
    checked: "23.12.2026",
  });
  assert.match(html, /<section class="source" id="tool">/u);
  assert.match(html, /<a href="https:\/\/example\.org\/">Page<\/a>/u);
  assert.match(html, /Проверено 23\.12\.2026/u);
});
