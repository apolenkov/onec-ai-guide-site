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
  "../docs/audit.md",
  "course.css",
  "primer.html",
  "deck.css",
  "../../../tools/course/course-look.css",
] as const;
const SCRIPT_NAMES = ["deck", "notes"] as const;
const EXIT_USAGE = 2;

function writeText(target: string, name: string, content: string): void {
  writeFileSync(join(target, name), content);
}

/** Copies the course pages and compiles the primer browser scripts. */
export function buildLearningDeck(outputDir: string): void {
  const target = resolve(outputDir);
  mkdirSync(target, { recursive: true });
  SITE_FILES.forEach((name) => {
    writeText(target, basename(name), readFileSync(join(SLIDES_DIR, name), "utf8"));
  });
  SCRIPT_NAMES.forEach((name) => {
    const source = readFileSync(join(SLIDES_DIR, `${name}.browser.ts`), "utf8");
    writeText(target, `${name}.js`, toBrowserJs(source));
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
