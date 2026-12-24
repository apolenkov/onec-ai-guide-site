// Tests of page-controls.browser.ts on the page of prices: the fields of a reader's team count the rows again.
import assert from "node:assert/strict";
import test from "node:test";

import { partOf, textOf } from "../built-pages.ts";
import { price } from "../guide/pages/price.ts";
import { type Handler, runBrowser } from "./fixtures.ts";

interface Cell {
  names: Set<string>;
  classList: { toggle: (name: string, on: boolean) => void };
}

function cell(classes: string): Cell {
  const names = new Set(classes.split(" ").filter(Boolean));
  const toggle = (name: string, on: boolean): void => {
    if (on) names.add(name);
    else names.delete(name);
  };
  return { names, classList: { toggle } };
}

/** A row of the built page with what the script reads and writes. */
function row(html: string) {
  const answers = [...html.matchAll(/<span ([^>]*data-money[^>]*)>([^<]*)<\/span>/gu)].map(
    ([, attributes = "", text = ""]) => {
      const answer = {
        textContent: text,
        replaceChildren: (shown: string) => {
          answer.textContent = shown;
        },
        dataset: Object.fromEntries(
          [...attributes.matchAll(/data-([\w-]+)="(\d+)"/gu)].map(([, name = "", value = ""]) => [
            name.replace(/-each$/u, "Each"),
            value,
          ]),
        ),
      };
      return answer;
    },
  );
  const cells = [...html.matchAll(/<i(?: class="([^"]*)")?><\/i>/gu)].map(([, classes = ""]) =>
    cell(classes),
  );
  return {
    answers,
    cells,
    querySelectorAll: () => answers,
    querySelector: () => ({ children: cells }),
  };
}

function line() {
  const attributes = new Set<string>();
  const parts = new Map<string, string>();
  return {
    attributes,
    parts,
    toggleAttribute: (name: string, on: boolean) => {
      if (on) attributes.add(name);
      else attributes.delete(name);
    },
    querySelector: (selector: string) => ({
      replaceChildren: (text: string) => parts.set(selector, text),
    }),
  };
}

/** Runs the script on the rows of the built page of prices. */
function open() {
  const rows = [...price.main.matchAll(/<li class="scale-[\s\S]*?<\/li>/gu)].map(([html]) =>
    row(html),
  );
  const field = (value: number, min: number, max: number) => {
    const input = {
      valueAsNumber: value,
      checkValidity: () =>
        Number.isInteger(input.valueAsNumber) &&
        input.valueAsNumber >= min &&
        input.valueAsNumber <= max,
    };
    return input;
  };
  const [people, hour] = [field(20, 10, 50), field(2000, 1000, 10_000)];
  const [ask, now] = [line(), line()];
  ask.attributes.add("hidden");
  const listeners = new Map<string, Handler>();
  const shown: string[] = [];
  const team = { removeAttribute: (name: string) => shown.push(name) };
  const parts = new Map<string, object>([
    [".team", team],
    [".ask", ask],
    [".now", now],
  ]);
  const section = {
    dataset: {
      weeks: partOf(price.main, /data-weeks="(\d+)"/u),
      perHour: partOf(price.main, /data-per-hour="(\d+)"/u),
    },
    querySelectorAll: (selector: string) => (selector === "input" ? [people, hour] : rows),
    querySelector: (selector: string) => parts.get(selector),
    addEventListener: (type: string, handler: Handler) => listeners.set(type, handler),
  };
  runBrowser("page-controls.browser.ts", {
    document: {
      querySelectorAll: (selector: string) => (selector === ".counter" ? [section] : []),
    },
  });
  const put = (size: number, cost: number, type = "input"): void => {
    people.valueAsNumber = size;
    hour.valueAsNumber = cost;
    listeners.get(type)?.({});
  };
  const read = () =>
    rows.map(({ answers, cells }) => ({
      hours: answers.map(({ textContent }) => textContent).join("-"),
      cells: cells.map(({ names }) => [...names].sort().join(" ")),
    }));
  return { put, read, ask, now, shown };
}

const counted = (cells: readonly string[], name: string): number =>
  cells.filter((classes) => classes.split(" ").includes(name)).length;

test("the script draws the team of the site exactly as the build does", () => {
  const built = [...price.main.matchAll(/<li class="scale-[\s\S]*?<\/li>/gu)].map(([html]) =>
    row(html).cells.map(({ names }) => [...names].sort().join(" ")),
  );
  const { read, shown } = open();
  assert.deepEqual(
    read().map(({ cells }) => cells),
    built,
  );
  assert.deepEqual(shown, ["hidden"]);
});

test("the bars and their numbers follow the team of the reader, the row for one team stays", () => {
  const { put, read, now } = open();
  const before = read();
  put(10, 4000);
  const [naparnik, own, adp] = read();
  assert.ok(naparnik && own && adp);
  assert.deepEqual([naparnik.hours, own.hours], ["0,2-0,9", "4,7-6,4"]);
  assert.deepEqual([counted(own.cells, "full"), counted(own.cells, "maybe")], [9, 4]);
  assert.deepEqual(adp, before[2]);
  assert.equal(now.parts.get("[data-team]"), "10");
  // A dear model and a cheap hour go past the end of the scale.
  put(10, 1000);
  assert.equal(counted(read()[1]?.cells ?? [], "more"), 1);
  put(20, 2000);
  assert.deepEqual(read(), before);
});

test("a wrong number leaves the bars as they are and shows what to put in", () => {
  const { put, read, ask, now } = open();
  put(10, 4000);
  const last = read();
  for (const [size, cost] of [
    [Number.NaN, 4000],
    [2, 4000],
    [12.5, 4000],
    [20, 500],
  ] as const) {
    put(10, 4000);
    put(size, cost);
    assert.deepEqual(read(), last);
    assert.ok(ask.attributes.has("hidden"), "not called wrong while typing");
    put(size, cost, "change");
    assert.ok(!ask.attributes.has("hidden"));
    assert.ok(now.attributes.has("hidden"));
  }
  put(20, 2000);
  assert.ok(ask.attributes.has("hidden"));
  assert.ok(!now.attributes.has("hidden"));
});

test("without a script the page shows the answer for one team and no fields", () => {
  assert.match(price.main, /<div class="team" hidden>/u);
  const rows = [...price.main.matchAll(/<li class="scale-[\s\S]*?<\/li>/gu)].map(([html]) =>
    textOf(html).replaceAll("\u00A0", " "),
  );
  assert.deepEqual(rows, ["1С:Напарник0,2-1,6 ч", "Своя модель4,1-5,8 ч", rows[2] ?? ""]);
  assert.match(rows[2] ?? "", /Только для 20 человек и часа 2 000 ₽$/u);
});
