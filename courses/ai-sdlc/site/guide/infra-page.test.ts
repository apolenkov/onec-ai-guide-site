// Tests the page of the infrastructure, with what Astra Dev Platform needs: the servers of the table add up, every cell names its source, and it stays
// inside what the documents say.

import assert from "node:assert/strict";
import { test } from "node:test";

import { textOf } from "../built-pages.ts";
import { at } from "../checked.ts";
import { guidePages } from "./guide-pages.ts";

const html = guidePages().find(({ output }) => output === "infra.html")?.html ?? "";
const text = textOf(html).replaceAll("\u00A0", " ");

/** The rows of the table: the name, then what each column says. */
const rows = new Map(
  [...html.matchAll(/<tr(?: class="total")?><th scope="row">([^<]*)<\/th>([\s\S]*?)<\/tr>/gu)].map(
    ([, name = "", cells = ""]) => [
      name,
      [...cells.matchAll(/<p>([^<]*)<\/p>/gu)].map(([, cell = ""]) =>
        cell.replaceAll("\u00A0", " "),
      ),
    ],
  ),
);

/** Cores, memory and disk in GB. */
type Size = readonly [number, number, number];

function sizeOf(cell: string): Size {
  const found = /(\d+) (?:ядер|ядра|CPU \(считаем ядрами\)), (\d+) ГБ, (\d+) (ГБ|ТБ)/u.exec(cell);
  assert.ok(found, cell);
  const [, cores, memory, disk, unit] = found;
  return [Number(cores), Number(memory), Number(disk) * (unit === "ТБ" ? 1000 : 1)];
}

const times = (count: number, [cores, memory, disk]: Size): Size => [
  count * cores,
  count * memory,
  count * disk,
];

const sum = (sizes: readonly Size[]): Size =>
  sizes.reduce(([a, b, c], [d, e, f]) => [a + d, b + e, c + f], [0, 0, 0]);

const cellOf = (name: string, column: number): string => at(rows.get(name) ?? [], column);
const countOf = (cell: string): number => Number(at(cell.split(" "), 0));

test("the servers of a trial add up to 34 cores, 116 GB of memory and 825 GB of disk", () => {
  const desk = cellOf("1. Удаленный стол", 0);
  const run = cellOf("3. Сборка 1С", 0);
  assert.deepEqual(
    sum([
      times(countOf(desk), sizeOf(desk)),
      sizeOf(cellOf("2. Код", 0)),
      times(countOf(run), sizeOf(run)),
      sizeOf(cellOf("4. Сервер 1С", 0)),
    ]),
    [34, 116, 825],
  );
});

test("the servers of a team add up to 232 cores besides the 36 of ADP and to 948 GB of memory", () => {
  const desks = times(
    countOf(cellOf("1. Удаленный стол", 1)),
    sizeOf(cellOf("1. Удаленный стол", 0)),
  );
  const runs = times(countOf(cellOf("3. Сборка 1С", 1)), sizeOf(cellOf("3. Сборка 1С", 0)));
  // 14 nodes of Termidesk: 12 of 2 cores and 4 GB by its document, 2 of 4 and 8 for the database and the queue.
  assert.match(cellOf("1. Удаленный стол", 1), /14 узлов/u);
  const entry = sum([times(12, [2, 4, 50]), times(2, [4, 8, 100])]);
  const own = sum([desks, runs, sizeOf(cellOf("4. Сервер 1С", 1)), entry]);
  const adpSize = sizeOf(cellOf("2. Код", 1));
  assert.equal(own[0], 232);
  assert.equal(adpSize[0], 36);
  assert.equal(own[1] + adpSize[1], 948);
  assert.equal(Math.round((own[2] + adpSize[2]) / 100) / 10, 6.8);
});

test("every cell of the table has the kind of its source", () => {
  assert.equal(rows.size, 8);
  const cells = [...html.matchAll(/<td[^>]*>[\s\S]*?<\/td>/gu)].map(([cell]) => cell);
  assert.equal(cells.length, 16);
  for (const cell of cells)
    assert.match(
      cell,
      /<small class="from">(?:оценка(?: по ценам магазинов, 24\.12\.2026)?|документация|цены [^<]+)<\/small>/u,
    );
});

test("the page shows the day, the parts of ADP, two choices and seven steps of a pilot", () => {
  assert.equal(html.split('<li class="node node-').length - 1, 8);
  assert.equal(html.split('class="answer').length - 1, 6);
  assert.equal(html.split('<li class="chosen">').length, 3);
  assert.equal(html.split('<li class="todo">').length, 8);
});

test("the infrastructure advises a place beside ADP and says what it did not find inside it", () => {
  assert.match(text, /Советуем команде/u);
  assert.match(text, /Удаленного стола и шаблона для 1С в ADP не нашли/u);
});

test("the cards of the ways in stand under the heading of their part", () => {
  const ways = /<section id="connect"[\s\S]*?<\/section>/u.exec(html)?.[0] ?? "";
  assert.equal(ways.split("<h3>").length - 1, 3);
  // The only heading of the second level is the one of the part itself.
  assert.equal(ways.split("<h2>").length, 2);
});

test("an hour of the day is a time a machine reads and the night is a word", () => {
  const hours = [...html.matchAll(/<time datetime="([^"]+)">([^<]+)<\/time>/gu)];
  assert.deepEqual(
    hours.map(([, machine, seen]) => [machine, seen]),
    [
      ["09:00", "9:00"],
      ["09:15", "9:15"],
      ["09:30", "9:30"],
      ["14:00", "14:00"],
      ["14:05", "14:05"],
      ["15:00", "15:00"],
      ["16:30", "16:30"],
    ],
  );
  assert.doesNotMatch(html, /<time>/u);
  assert.match(html, /<span>ночь<\/span>/u);
});

test("the line of jumps leads to every section in the order of the page", () => {
  const places = ["place", "connect", "day", "adp", "buy", "pilot"];
  const jumps = /<nav class="jump"[\s\S]*?<\/nav>/u.exec(html)?.[0] ?? "";
  assert.deepEqual(
    [...jumps.matchAll(/href="#([a-z]+)"/gu)].map(([, id]) => id),
    places,
  );
  const found = [...html.matchAll(/<(?:section|div) id="([a-z]+)"/gu)].map(([, id]) => id);
  assert.deepEqual(found, places);
});

test("the merge and the two weeks of the pilot say what counts as success", () => {
  assert.match(text, /Двое правят форму через Git: слияние без потерь/u);
  assert.match(text, /Две недели: задачи дошли до тестовой базы/u);
});

test("the page says that nobody ran it and promises nothing the documents do not", () => {
  assert.match(text, /ADP у нас нет, сами не запускали: все по документам на 24\.12\.2026/u);
  assert.doesNotMatch(text, /ADP поддерживает|GPU нужны|цена Астры|хватит на 20|7 675 300|ё/iu);
});
