import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import { ROOT } from "../../scripts/lib/site.ts";

// The README table is what the reader sees; cases.json is what the 1C test and the browser test read.
const TABLE_START = "| Адрес | Действие менеджера | Что делает 1С |";

/** Rows of the first Markdown table that starts with the given header, as arrays of cells. */
function tableRows(markdown, header) {
  const lines = markdown.split(/\r?\n/);
  const start = lines.indexOf(header);
  if (start < 0) return null;
  const rows = [];
  for (const line of lines.slice(start + 2)) {
    if (!line.startsWith("|")) break;
    rows.push(line.slice(1, -1).split("|").map((cell) => cell.trim()));
  }
  return rows;
}

test("the README table and examples/order-address/cases.json list the same rows", async () => {
  const readme = await readFile(path.join(ROOT, "README.md"), "utf8");
  const { policy, cases } = JSON.parse(await readFile(path.join(ROOT, "examples/order-address/cases.json"), "utf8"));
  assert.equal(policy, "warning-only");
  assert.ok(cases.every((row) => typeof row.warns === "boolean"), "Every row must declare a warning decision; none may be skipped");
  const rows = tableRows(readme, TABLE_START);
  assert.ok(rows, `README.md has no table starting with ${TABLE_START}`);
  assert.deepEqual(rows, cases.map((row) => [row.address, row.action, row.outcome]));
});

test("the table is read from text with Windows line endings", () => {
  const readme = [TABLE_START, "|---|---|---|", "| Пустой | Провести | Запрещает проведение |", "", "Текст"].join("\r\n");
  assert.deepEqual(tableRows(readme, TABLE_START), [["Пустой", "Провести", "Запрещает проведение"]]);
});
