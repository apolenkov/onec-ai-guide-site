// Builds the offline course and its introductory deck.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { parseArgs } from "node:util";

import { toBrowserJs } from "../../../tools/lib/browser.ts";

const SLIDES_DIR = import.meta.dirname;
const SITE_FILES = [
  "index.html",
  "setup.html",
  "lab.html",
  "audit.html",
  "course.css",
  "primer.html",
  "phone.html",
  "phone-ai.html",
  "deck.css",
  "deck-print.css",
] as const;
/** Files the pages ask for that do not lie next to them. */
const SHARED_FILES = [
  "../docs/audit.md",
  "../../../tools/course/course-look.css",
  "../../../tools/course/course-variables.css",
] as const;
const SCRIPTS = [
  ["deck.browser.ts", "deck.js"],
  ["notes.browser.ts", "notes.js"],
  ["phone-notes.browser.ts", "phone-notes.js"],
  ["../../../tools/course/code-scroll.browser.ts", "code-scroll.js"],
] as const;
const EXIT_USAGE = 2;
const USAGE = "Usage: npm run build:learning -- <output-directory>";

function writeText(target: string, name: string, content: string): void {
  writeFileSync(join(target, name), content);
}

function readText(name: string): string {
  return readFileSync(join(SLIDES_DIR, name), "utf8");
}

/** The shared files and compiled scripts of the course by the names the pages ask for. The published site keeps
 * them next to the sources of the pages (scripts/build-site.ts). */
export function courseResources(): ReadonlyMap<string, string> {
  return new Map([
    ...SHARED_FILES.map((name) => [basename(name), readText(name)] as const),
    ...SCRIPTS.map(([source, output]) => [output, toBrowserJs(readText(source))] as const),
  ]);
}

/** Copies the course pages and compiles the deck browser scripts. */
export function buildLearningDeck(outputDir: string): void {
  const target = resolve(outputDir);
  mkdirSync(target, { recursive: true });
  SITE_FILES.forEach((name) => {
    writeText(target, name, readText(name));
  });
  courseResources().forEach((content, name) => {
    writeText(target, name, content);
  });
}

/** Reads the output directory from `--result <path>` or the first positional argument. */
export function parseOutput(argv: readonly string[]): string {
  const { values, positionals } = parseArgs({
    args: [...argv],
    allowPositionals: true,
    options: { result: { type: "string" } },
  });
  const output = values.result ?? positionals[0];
  if (output === undefined || output.trim() === "") throw new Error(USAGE);
  return output;
}

function main(argv: readonly string[]): void {
  let output: string;
  try {
    output = parseOutput(argv);
  } catch (error: unknown) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(EXIT_USAGE);
  }
  buildLearningDeck(output);
  console.log(`Built onec-learning course in ${resolve(output)}`);
}

if (import.meta.main) main(process.argv.slice(2));
