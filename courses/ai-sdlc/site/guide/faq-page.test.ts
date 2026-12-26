// Tests the page of questions: every question shows its proof in full, hides only commands,
// and the quotes come from the runs they name.

import assert from "node:assert/strict";
import { test } from "node:test";

import { linksIn, textOf } from "../built-pages.ts";
import { guidePages } from "./guide-pages.ts";
import { REFERENCE } from "./reference.ts";

const pages = guidePages();
const html = pages.find(({ output }) => output === "faq.html")?.html ?? "";
const text = textOf(html).replaceAll("\u00A0", " ");

/** A question with its parts: from its place to the next one. */
const sections = [...html.matchAll(/<section id="([\w-]+)" class="part">([\s\S]*?)<\/section>/gu)];

/** The questions of the proofs, then the six of the disputes. */
const PLACES = [
  "rules",
  "broken-test",
  "real-data",
  "db-copy",
  "gde-params",
  "one-module",
  "exit-code",
  "one-line",
  "ext-check",
  "other-platform",
];

test("the page holds ten questions in the order of the line of jumps", () => {
  assert.deepEqual(
    sections.map(([, id]) => id),
    PLACES,
  );
  const jumps = /<nav class="jump"[\s\S]*?<\/nav>/u.exec(html)?.[0] ?? "";
  assert.deepEqual(
    [...jumps.matchAll(/href="#([\w-]+)"/gu)].map(([, id]) => id),
    PLACES,
  );
});

test("every question shows its answer, its proof, its source and hides only commands", () => {
  for (const [, id, whole = ""] of sections) {
    const [body = "", rest = ""] = whole.split('<p class="from">');
    assert.ok(id !== "");
    assert.match(body, /^<h2>[\s\S]*?<\/h2><p class="answer">[\s\S]*?<\/p>/u);
    // The last question has no run of its own: it says what was not tried.
    const proof =
      id === "other-platform"
        ? /<div class="evidence"><p>/u
        : /<div class="evidence">[\s\S]*?<pre/u;
    assert.match(body, proof, id);
    assert.match(rest, /^Откуда: <a href="[^"]+">[^<]+<\/a>/u);
    assert.doesNotMatch(body, /<details/u);
    assert.equal(rest.split("<details").length - 1, 1, id);
    assert.match(rest, /<details class="repeat"><summary>Повторить самому<\/summary>/u);
  }
});

test("each of the first four questions names the run its proof came from", () => {
  const of = (id: string): string => sections.find(([, place]) => place === id)?.[0] ?? "";
  assert.match(of("rules"), /blob\/main\/README\.md/u);
  assert.match(textOf(of("rules")), /В пробе 27\.12\.2026 проверки поймали все 97 поломок/u);
  assert.match(of("rules"), /blob\/main\/docs\/gates\.md/u);
  assert.match(of("broken-test"), /blob\/main\/docs\/gates\.md/u);
  for (const id of ["rules", "broken-test"]) {
    assert.doesNotMatch(of(id), /43 из 43/u);
    assert.match(of(id), /число поломок зависит от версии/u);
  }
  assert.match(of("real-data"), /issues\/4/u);
  assert.match(of("real-data"), /blob\/main\/CHANGELOG\.md/u);
  assert.match(of("db-copy"), /href="index\.html#delivery"/u);
});

test("the disputes stand under their own heading and keep the three tiles", () => {
  assert.match(text, /Частые возражения и что показала проба/u);
  const tiles = /<div class="tiles">([\s\S]*?)<\/div><\/div>/u.exec(html)?.[1] ?? "";
  assert.deepEqual(
    [...tiles.matchAll(/<b>([^<]+)<\/b>/gu)].map(([, sign]) => sign),
    ["Да", "Нет", "Да"],
  );
});

/** The lines of the runs that carry the answers, by question. */
const PRINTED: Readonly<Record<string, readonly string[]>> = {
  rules: ["Самопроверка: 97 из 97 поломок поймано"],
  "broken-test": ["ожидалось False, получено True", "Не совпало проверок: 3"],
  "real-data": ["платформа молча обрезала номер"],
  "db-copy": ["вернули копию, и новые заказы пропали"],
  "gde-params": [
    "по реквизиту, ГДЕ: EUR 34.00",
    "по реквизиту, параметры: EUR 34.00; USD 31.00",
    "по измерению, ГДЕ: USD 31.10",
    "по измерению, параметры: USD 31.10",
  ],
  "one-module": ["строка 3 EmptyCodeBlock", "7 MagicNumber, 1 ConsecutiveEmptyLines"],
  "exit-code": ["код возврата: 101, DumpResult: 101", "код возврата: 0, DumpResult: 0"],
  "one-line": ["72 564 байта, как у пустой базы", "сам файл новая.cf: 81 794 байта"],
  "ext-check": ["проверка расширений пусто", 'проверка расширений Не найден метод "Нужно'],
};

test("the proof of a question holds the lines its run printed", () => {
  for (const [id, lines] of Object.entries(PRINTED)) {
    const section = sections.find(([, place]) => place === id)?.[2] ?? "";
    const [proof = ""] = section.split('<p class="from">');
    const words = textOf(proof).replaceAll(/\s+/gu, " ");
    for (const line of lines) assert.ok(words.includes(line), `${id}: ${line}`);
  }
});

test("the page has the script of the button that copies a command", () => {
  assert.match(html, /data-copy/u);
  assert.match(html, /<script src="page-controls\.js" defer><\/script>/u);
});

test("the page closes with the line of where it ran and carries no path of a computer", () => {
  assert.match(text, /учебной версии 8\.5\.4, Linux\. Под Windows и 8\.3 запусков не было/u);
  assert.doesNotMatch(text, /TypeScript|ё/iu);
  assert.doesNotMatch(html, /\/Users\/|[A-Za-z]:\\Users\\/u);
});

test("the page leads to the standard and to the documents of 1С", () => {
  const hrefs = linksIn(html).map(({ href }) => href);
  assert.ok(hrefs.includes("index.html#delivery"));
  for (const host of ["its.1c.ru", "forum.infostart.ru"])
    assert.ok(
      hrefs.some((href) => href.includes(host)),
      host,
    );
});

test("restore only if no new orders have arrived", () => {
  const copy = sections.find((part) => part[1] === "db-copy");
  const decision = textOf(copy?.[2] ?? "");
  assert.match(decision, /заказов не было: верните копию/u);
  assert.match(decision, /Появились заказы: не загружайте копию.*в новой версии/u);
});

test("the extension can silently fail even when the configuration passes", () => {
  const trial = sections.find((part) => part[1] === "ext-check")?.[2] ?? "";
  const [answer = "", proof = ""] = trial.split('<div class="evidence">');
  assert.match(textOf(answer), /1С открылась без сообщений, а доработка перестала работать/u);
  assert.match(textOf(answer), /После обновления базы проверка расширений/u);
  assert.doesNotMatch(answer, /CheckModules|CheckConfig|16 ключей/u);
  assert.match(textOf(proof), /CheckConfig, 16 ключей/u);
});

test("the four trials are linked from their answers and the review stage", () => {
  const target = `${REFERENCE}/blob/main/tests/platform/README.md`;
  const index = pages.find(({ output }) => output === "index.html")?.html ?? "";
  const review = index.split('<li id="review">')[1]?.split('<li id="tests">')[0] ?? "";
  assert.ok(linksIn(review).some(({ href }) => href === target));
  for (const id of ["one-module", "exit-code", "ext-check"]) {
    const answer = sections.find(([, place]) => place === id)?.[2] ?? "";
    const source = answer.split('<p class="from">')[1]?.split("</p>")[0] ?? "";
    assert.ok(
      linksIn(source).some(({ href }) => href === target),
      id,
    );
  }
  assert.match(text, /25 и 26\.12\.2026/u);
  assert.match(text, /один модуль за несколько секунд/u);
  assert.match(text, /26\.12\.2026 при запуске 1С вызвали функцию.*Да → Нет → Да/u);
  assert.doesNotMatch(text, /Автотест на саму доработку поймал бы/u);
});
