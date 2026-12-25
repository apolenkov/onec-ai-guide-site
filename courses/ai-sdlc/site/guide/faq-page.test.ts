// Tests the page of questions: every question shows its proof in full, hides only commands,
// and the quotes come from the runs they name.

import assert from "node:assert/strict";
import { test } from "node:test";

import { linksIn, textOf } from "../built-pages.ts";
import { guidePages } from "./guide-pages.ts";

const html = guidePages().find(({ output }) => output === "faq.html")?.html ?? "";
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
  for (const [, id, body = ""] of sections) {
    assert.ok(id !== "");
    assert.match(body, /^<h2>[\s\S]*?<\/h2><p class="answer">[\s\S]*?<\/p>/u);
    assert.match(body, /<div class="proof">[\s\S]*?<pre[\s\S]*?<\/pre>/u);
    assert.match(body, /<p class="from">Откуда: <a href="[^"]+">[^<]+<\/a>/u);
    const closed = body.split("<details").length - 1;
    assert.equal(closed, 1, body.slice(0, 40));
    assert.match(body, /<details class="repeat"><summary>Повторить самому<\/summary>/u);
  }
});

test("each of the first four questions names the run its proof came from", () => {
  const of = (id: string): string => sections.find(([, place]) => place === id)?.[0] ?? "";
  assert.match(of("rules"), /blob\/main\/README\.md/u);
  assert.match(of("rules"), /blob\/main\/docs\/gates\.md/u);
  assert.match(of("broken-test"), /blob\/main\/docs\/gates\.md/u);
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

test("every quote is what the program of 25.12.2026 printed", () => {
  assert.match(text, /Самопроверка: 47 из 47 поломок поймано/u);
  assert.match(text, /Не совпало проверок: 3/u);
  assert.match(text, /платформа молча обрезала номер/u);
  assert.match(text, /вернули копию, и новые заказы пропали/u);
});

test("the page closes with the line of where it ran and carries no path of a computer", () => {
  assert.match(
    text,
    /Запускали на учебной 1С 8\.5\.4 для Linux, 25\.12\.2026\. На 8\.3 и Windows не запускали: повторите на копии базы/u,
  );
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
