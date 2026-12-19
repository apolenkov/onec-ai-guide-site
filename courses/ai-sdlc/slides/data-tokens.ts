/**
 * Fills `{{file.key}}` marks in deck, briefing and slide sources with values from
 * `courses/ai-sdlc/data/<file>.yaml`, so a number used in several places is kept once.
 * A mark without a value stops the build.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { parse } from "yaml";

import { isRecord } from "../../../tools/diagrams/shape.ts";

const DATA_DIR = join(import.meta.dirname, "..", "data");
const MARK_DELIMITER_LENGTH = 2;
const ERROR_PREVIEW_LENGTH = 40;
export const MARK = /\{\{([a-z][a-zA-Z]*)\.([a-zA-Z][a-zA-Z.]*)\}\}/g;

/** The data files the marks of `text` name, each read once, in order of first mention. */
function loadFiles(text: string, dataDir: string): Map<string, unknown> {
  const names = new Set([...text.matchAll(MARK)].map((match) => match[1] ?? ""));
  return new Map(
    [...names].map((name) => [name, parse(readFileSync(join(dataDir, `${name}.yaml`), "utf8"))]),
  );
}

/** The value a mark `{{file.key}}` points to; a data value is a string or a number. */
function markValue(files: ReadonlyMap<string, unknown>, mark: string): string {
  const [file = "", ...path] = mark.slice(MARK_DELIMITER_LENGTH, -MARK_DELIMITER_LENGTH).split(".");
  const value = path.reduce<unknown>(
    (inner, part) => (isRecord(inner) ? inner[part] : undefined),
    files.get(file),
  );
  if (typeof value !== "string" && typeof value !== "number") {
    throw new Error(`нет значения для ${mark} в data/${file}.yaml`);
  }
  return String(value);
}

/** Returns `text` with every mark replaced; throws on an unknown file or key and on a broken mark. */
export function fillData(text: string, dataDir = DATA_DIR): string {
  const files = loadFiles(text, dataDir);
  const filled = text.replace(MARK, (mark) => markValue(files, mark));
  const broken = filled.indexOf("{{");
  if (broken !== -1)
    throw new Error(`метка без значения: ${filled.slice(broken, broken + ERROR_PREVIEW_LENGTH)}`);
  return filled;
}
