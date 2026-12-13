import { readdir } from "node:fs/promises";
import path from "node:path";

export const ROOT = path.resolve(import.meta.dirname, "..", "..");
export const SITE_URL = "https://apolenkov.github.io/onec-ai-guide-site/";
export const REPOSITORY_URL = "https://github.com/apolenkov/onec-ai-guide-site/";

// Chapter navigation is on the page but not in the printed edition. The download check and the
// PDF printing both read this list, so they cannot disagree about which navigation is left out.
export const NAVIGATION_CLASSES = ["chapter-context", "chapter-start", "chapter-continue", "part-navigation", "topic-neighbors"];

/** The elements removed from an article before it is printed: scripts, styles, navigation, hidden parts. */
export const PRINT_EXCLUDED_SELECTOR = ["script", "style", "nav", ...NAVIGATION_CLASSES.map((name) => `.${name}`), "[hidden]"].join(", ");

const SKIPPED_DIRS = new Set([".git", "node_modules", "test-results", "playwright-report", "openspec"]);

/** A relative path with "/" as the separator, whatever the system uses. */
export const toPosix = (file, separator = path.sep) => file.split(separator).join("/");

/** Paths relative to root of files with the given extensions, sorted, with "/" as the separator on every system. */
export async function listFiles(extensions, root = ROOT) {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && extensions.includes(path.extname(entry.name)))
    .map((entry) => toPosix(path.relative(root, path.join(entry.parentPath, entry.name))))
    .filter((file) => !file.split("/").some((part) => SKIPPED_DIRS.has(part)))
    .sort();
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, name) => {
    if (name[0] === "#") {
      const code = name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : Number(name.slice(1));
      return String.fromCodePoint(code);
    }
    return ENTITIES[name.toLowerCase()] ?? match;
  });
}

/** Collapses every kind of space and drops soft hyphens so text from different formats compares equal. */
export function normalizeText(text) {
  return text.normalize("NFC").replace(/\u00ad/g, "").replace(/\s+/gu, " ").trim();
}

export function lineOf(text, index) {
  return text.slice(0, index).split("\n").length;
}
