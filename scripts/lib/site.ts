// Shared site constants and path helpers for the publication checks and tests.
import { readdir } from "node:fs/promises";
import path from "node:path";

export const ROOT = path.resolve(import.meta.dirname, "..", "..");
export const SITE_URL = "https://apolenkov.github.io/onec-ai-guide-site/";
export const REPOSITORY_URL = "https://github.com/apolenkov/onec-ai-guide-site/";

/** The former later parts of a chapter, such as docs/pilot-02.html: small pages that lead into the chapter now. */
export const PART_SUFFIX = /-\d{2}(?=\.html$)/u;

/** A page a reader stays on: a former address of a chapter part moves on at once. */
export const staysOpen = (file: string): boolean => !PART_SUFFIX.test(file);

// Chapter navigation is on the page but not in the printed edition. The download check and the
// PDF printing both read this list, so they cannot disagree about which navigation is left out.
export const NAVIGATION_CLASSES = [
  "chapter-context",
  "chapter-start",
  "chapter-continue",
  "topic-neighbors",
];

/** The elements removed from a chapter before it is printed: scripts, styles, its frame, navigation, hidden parts. */
export const PRINT_EXCLUDED_SELECTOR = [
  "script",
  "style",
  "header",
  "footer",
  "nav",
  ...NAVIGATION_CLASSES.map((name) => `.${name}`),
  "[hidden]",
].join(", ");

// courses/ and tools/ hold the sources and the build; the checks read the published pages they make.
const SKIPPED_DIRS = new Set([
  ".git",
  "courses",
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
/** The marks of the build for the ends of lines: a soft hyphen and a word joiner. */
const LINE_MARKS = /[\u00ad\u2060]/g;
const SPACES = /\s+/gu;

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

/** Collapses every kind of space and drops the marks for the ends of lines, so text from different formats compares equal. */
export function normalizeText(text: string): string {
  return text.normalize("NFC").replace(LINE_MARKS, "").replace(SPACES, " ").trim();
}

export function lineOf(text: string, index: number): number {
  return text.slice(0, index).split("\n").length;
}
