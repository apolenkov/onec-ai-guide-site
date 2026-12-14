/**
 * Fills `{{file.key}}` marks in deck, briefing and slide sources with values from
 * `courses/ai-sdlc/data/<file>.json`, so a number used in several places is kept once.
 * A mark without a value stops the build.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const DATA_DIR = join(import.meta.dirname, "..", "data");
export const MARK = /\{\{([a-z][a-zA-Z]*)\.([a-zA-Z][a-zA-Z.]*)\}\}/g;

/** Returns `text` with every mark replaced; throws on an unknown file or key and on a broken mark. */
export function fillData(text: string, dataDir = DATA_DIR): string {
  const files = new Map<string, unknown>();
  const filled = text.replace(MARK, (mark, file: string, key: string) => {
    if (!files.has(file)) files.set(file, JSON.parse(readFileSync(join(dataDir, `${file}.json`), "utf8")));
    let value = files.get(file);
    for (const part of key.split(".")) {
      value = value && typeof value === "object" ? (value as Record<string, unknown>)[part] : undefined;
    }
    if (typeof value !== "string" && typeof value !== "number") {
      throw new Error(`нет значения для ${mark} в data/${file}.json`);
    }
    return String(value);
  });
  if (filled.includes("{{")) throw new Error(`метка без значения: ${filled.slice(filled.indexOf("{{"), filled.indexOf("{{") + 40)}`);
  return filled;
}
