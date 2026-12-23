// Tests the page of the installation: it shows the run in full, and the run fits the example it was made with.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { ROOT } from "../../../../scripts/lib/site.ts";
import { type OrderCase, parseOrderCases } from "../../../../tests/helpers/order-cases.ts";
import type { TerminalLine } from "./components/code.ts";
import { start } from "./pages/start.ts";
import {
  ARCHIVE,
  BREAK,
  CLAUDE_START,
  DEMO,
  EDT_PROMPT,
  FORM_CHANGE,
  PICKUP_CASE,
  PROMPT,
  RULE_CHANGE,
  RUN_FILES,
  runs,
} from "./start-page-run.ts";

const example = (file: string): Promise<string> =>
  readFile(path.join(ROOT, "examples/order-address", file), "utf8");

/** The text of a piece of code as a reader copies it. */
const codeText = (html: string): string =>
  html
    .replace(/<[^>]+>/gu, "")
    .replaceAll("&quot;", '"')
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");

const blocks = [...start.main.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/gu)].map(([, html = ""]) =>
  codeText(html),
);
const textsOf = (lines: readonly TerminalLine[]): string[] => lines.map(([, text]) => text);

const isCommand = ([kind]: TerminalLine): boolean => kind === "command";

test("the page shows every block of the run in its order and adds only the start of Claude Code", () => {
  const { pickupDone, commit, ...before } = runs;
  const shown: readonly (readonly TerminalLine[])[] = [
    ...Object.values(before),
    CLAUDE_START,
    pickupDone,
    commit,
  ];
  const terminals = shown.flatMap((lines) => [
    textsOf(lines.filter(isCommand)).join("\n"),
    textsOf(lines.filter((line) => !isCommand(line))).join("\n"),
  ]);
  assert.deepEqual(
    blocks.filter((block) => terminals.includes(block)),
    terminals,
  );
  assert.equal(start.main.split('<div class="commands" data-copy>').length - 1, shown.length);
});

test("the page gives the file, the case and the prompts in full", () => {
  for (const text of [DEMO, PICKUP_CASE, PROMPT, EDT_PROMPT])
    assert.ok(blocks.includes(text), text);
});

test("the example is the one the blocks were run with", async () => {
  for (const [file, digest] of Object.entries(RUN_FILES)) {
    const found = createHash("sha256")
      .update(await example(file))
      .digest("hex");
    assert.equal(found, digest, `run the steps again: ${file} has changed`);
  }
});

test("the page and the checks of the ROOT use one version of OneScript", async () => {
  const workflow = await readFile(path.join(ROOT, ".github/workflows/ci.yml"), "utf8");
  const version = /SCRIPT_VERSION: (\S+)/u.exec(workflow)?.[1] ?? "";
  assert.equal(ARCHIVE, `OneScript-${version}-osx-arm64.zip`);
});

interface Case extends OrderCase {
  delivery?: string;
}

type Rule = (address: string, posting: boolean, pickup: boolean) => boolean;

const FILLED = "ул. Учебная, 1";
const EMPTY = ["", "   "];
const addresses = new Map([
  ["Заполнен", [FILLED]],
  ["Пустой", EMPTY],
  ["Любой", [FILLED, ...EMPTY]],
]);

const answer = (value: boolean): string => (value ? "True" : "False");

/** The line test.os prints for one address of a case. */
function lineOf({ address, action, delivery, warns }: Case, value: string, got: boolean): string {
  const means = delivery === undefined ? "" : `, ${delivery.toLowerCase()}`;
  const name = `${address}, ${action.toLowerCase()}${means} [адрес «${value}»]`;
  return got === warns
    ? `ok    ${name}`
    : `FAIL  ${name}: ожидалось ${answer(warns)}, получено ${answer(got)}`;
}

/** The lines test.os prints for the cases when the module holds this rule. */
function printed(cases: readonly Case[], rule: Rule): string[] {
  return cases.flatMap((row) =>
    (addresses.get(row.address) ?? []).map((value) =>
      lineOf(row, value, rule(value, row.action === "Провести", row.delivery !== undefined)),
    ),
  );
}

const checksOf = (lines: readonly TerminalLine[]): string[] =>
  textsOf(lines).filter((text) => /^(?:ok|FAIL) /u.test(text));

test("the output on the page follows from the cases of the example", async () => {
  const { cases } = parseOrderCases(await example("cases.json"));
  const [pickup] = parseOrderCases(`{"policy": "", "cases": [${PICKUP_CASE}]}`).cases;
  assert.ok(pickup);
  const added = [{ ...pickup, delivery: "Самовывоз" }];
  const isEmpty = (address: string): boolean => address.trim() === "";
  const shipped: Rule = (address, posting) => posting && isEmpty(address);
  assert.deepEqual(checksOf(runs.example), printed(cases, shipped));
  assert.deepEqual(
    checksOf(runs.broken),
    printed(cases, (address, posting) => posting || isEmpty(address)),
  );
  assert.deepEqual(checksOf(runs.pickupMissing), printed(added, shipped));
  assert.deepEqual(
    checksOf(runs.pickupDone),
    printed(added, (address, posting, isPickup) => posting && !isPickup && isEmpty(address)),
  );
});

test("the lines a reader or the AI changes are in the example", async () => {
  const [rule, form] = [await example("common-module.bsl"), await example("form-module.bsl")];
  for (const line of [...BREAK.removed, ...RULE_CHANGE.removed]) assert.ok(rule.includes(line));
  for (const line of FORM_CHANGE.removed) assert.ok(form.includes(line));
});

test("the limit of 1C on macOS stands before the first step and once", () => {
  const [before = "", after = ""] = start.main.split('id="step-1"');
  assert.match(
    before,
    /Шаги 4-5: 1С заявлена <a href="https:\/\/dl04\.1c\.ru\/[^"]+">до macOS&nbsp;26<\/a>/u,
  );
  assert.doesNotMatch(after, /macOS&nbsp;26|аренда Windows/u);
});

test("the closed steps name the files and the module of the example", () => {
  const closed = codeText(start.main.split('id="step-4"')[1] ?? "");
  for (const name of ["common-module.bsl", "form-module.bsl"])
    assert.ok(closed.includes(name), name);
  // Both the Designer and EDT need the module under the name the form calls.
  assert.equal(closed.split("ЗаказыПокупателейКлиентСервер").length - 1, 2);
});

test("a reader from Russia goes on from step 2 to step 6", () => {
  const [, second = ""] = start.main.split('<section class="part" id="step-2">');
  const [part = ""] = second.split("</section>");
  assert.match(part, /href="#way">[\s\S]*href="#step-6">Из России: к шагу 6/u);
});

test("the handler is chosen in the form after its code is pasted", () => {
  const [, pasted = ""] = start.main.split("<h3>Вставьте form-module.bsl в модуль формы</h3>");
  assert.match(pasted, /^[\s\S]{0,900}Перед записью: выберите ПередЗаписью<\/h3>[\s\S]*Fn\+F7/u);
});

test("a step that was not run says so on the way and stands closed under its own heading", () => {
  const [way = "", later = ""] = start.main.split("<h2>Дальше не проверено</h2>");
  const states = way
    .split('<h2><a href="#step-')
    .slice(1)
    .map((stop) => stop.includes('class="cell-checked"'));
  assert.deepEqual(states, [true, true, true, false, false, false]);
  assert.equal(way.split("<dd>Не проверено</dd>").length, 4);
  // An id inside a closed block opens it when the way links to it.
  for (const id of ["step-4", "step-5", "step-6", "remove"])
    assert.match(later, new RegExp(`<details><summary>[^<]+</summary><div id="${id}">`, "u"));
});
