// Shared site constants and path helpers for the publication checks and tests.
import { readdir } from "node:fs/promises";
import path from "node:path";

export const ROOT = path.resolve(import.meta.dirname, "..", "..");
export const SITE_URL = "https://apolenkov.github.io/onec-ai-guide-site/";
export const REPOSITORY_URL = "https://github.com/apolenkov/onec-ai-guide-site/";
/** The public example made by the standard of the site; the only repository a site page may lead outside to. */
export const EXAMPLE_URL = "https://github.com/apolenkov/onec-order-reference";

/** The former later parts of a chapter, such as docs/pilot-02.html. */
export const PART_SUFFIX = /-\d{2}(?=\.html$)/u;

// courses/ and tools/ hold the sources and the build; the checks read the published pages they make.
// docs/gif/ holds the frames of the README animation, not a page.
// .cache/ is local build output and scratch: every other tool ignores it, and the README sends builds there.
const SKIPPED_DIRS = new Set([
  ".cache",
  ".git",
  "courses",
  "gif",
  "tools",
  "node_modules",
  "test-results",
  "playwright-report",
  "openspec",
]);
const ENTITIES: Readonly<Record<string, string>> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};
const ENTITY_PATTERN = /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi;

/** A relative path with "/" as the separator, whatever the system uses. */
export function toPosix(file: string, separator = path.sep): string {
  return file.split(separator).join("/");
}

/** Paths relative to root of files with the given extensions, sorted, with "/" on every system. */
export async function listFiles(extensions: readonly string[], root = ROOT): Promise<string[]> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && extensions.includes(path.extname(entry.name)))
    .map((entry) => toPosix(path.relative(root, path.join(entry.parentPath, entry.name))))
    .filter((file) => !file.split("/").some((part) => SKIPPED_DIRS.has(part)))
    .sort();
}

function decodeEntity(match: string, name: string): string {
  if (name.startsWith("#")) {
    const code =
      name[1]?.toLowerCase() === "x" ? parseInt(name.slice(2), 16) : Number(name.slice(1));
    return String.fromCodePoint(code);
  }
  return ENTITIES[name.toLowerCase()] ?? match;
}

export function decodeEntities(text: string): string {
  return text.replace(ENTITY_PATTERN, decodeEntity);
}

export function lineOf(text: string, index: number): number {
  return text.slice(0, index).split("\n").length;
}
