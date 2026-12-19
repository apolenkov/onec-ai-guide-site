// Text helpers of the stage content guards: sections and Markdown tables of a chapter or template.
import assert from "node:assert/strict";

export function sectionOf(text: string, prefix: string): string {
  const lines = text.split("\n");
  const start = lines.findIndex((line) => line.startsWith(`## ${prefix}`));
  assert.ok(start >= 0, `нет раздела "${prefix}"`);
  const end = lines.findIndex((line, index) => index > start && line.startsWith("## "));
  return lines
    .slice(start + 1, end < 0 ? undefined : end)
    .join("\n")
    .trim();
}

function tableCells(line: string): string[] {
  return line
    .slice(1, -1)
    .split("|")
    .map((cell) => cell.trim());
}

export function tableRows(text: string): string[][] {
  return text
    .split("\n")
    .filter((line) => line.startsWith("|") && !/^\|[\s:-]+\|/u.test(line))
    .map(tableCells);
}
