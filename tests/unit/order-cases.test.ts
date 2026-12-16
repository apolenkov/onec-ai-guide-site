// Tests that the README decision table and the browser order cases stay in sync.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { ROOT } from "../../scripts/lib/site.ts";
import { type OrderCase, parseOrderCases } from "../helpers/order-cases.ts";

const TABLE_START = "| Адрес | Действие менеджера | Что делает 1С |";
const TRAILING_CELL_SPACE = 2;

function tableCells(line: string): string[] {
  return line
    .slice(1, -1)
    .split("|")
    .map((cell) => cell.trim());
}

/** Rows of the first Markdown table that starts with the given header, as arrays of cells. */
function tableRows(markdown: string, header: string): string[][] | null {
  const lines = markdown.split(/\r?\n/);
  const headerCells = tableCells(header);
  const start = lines.findIndex(
    (line) => line.startsWith("|") && tableCells(line).join("|") === headerCells.join("|"),
  );
  if (start < 0) return null;
  const rows: string[][] = [];
  for (const line of lines.slice(start + TRAILING_CELL_SPACE)) {
    if (!line.startsWith("|")) break;
    rows.push(tableCells(line));
  }
  return rows;
}

function caseRow(row: OrderCase): string[] {
  return [row.address, row.action, row.outcome];
}

test("the README table and examples/order-address/cases.json list the same rows", async () => {
  const readme = await readFile(path.join(ROOT, "README.md"), "utf8");
  const { policy, cases } = parseOrderCases(
    await readFile(path.join(ROOT, "examples/order-address/cases.json"), "utf8"),
  );
  assert.equal(policy, "warning-only");
  assert.ok(
    cases.every((row) => typeof row.warns === "boolean"),
    "Every row must declare a warning decision; none may be skipped",
  );
  const rows = tableRows(readme, TABLE_START);
  assert.ok(rows, `README.md has no table starting with ${TABLE_START}`);
  assert.deepEqual(rows, cases.map(caseRow));
});

test("the table is read from text with Windows line endings", () => {
  const readme = [
    TABLE_START,
    "|---|---|---|",
    "| Пустой | Провести | Запрещает проведение |",
    "",
    "Текст",
  ].join("\r\n");
  assert.deepEqual(tableRows(readme, TABLE_START), [
    ["Пустой", "Провести", "Запрещает проведение"],
  ]);
});
