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
  "phone-checks.html",
  "phone-ai.html",
  "deck.css",
  "deck-print.css",
  "path.css",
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
/** The one setting of the example links and labels: the address of a repository that holds the same example
 * (config/ as src/, start/ as src/ on the branch track/ai). Unset: the links stay as the pages have them. */
const EXAMPLE_SETTING = "ONEC_EXAMPLE_REPO";
const EXAMPLE_LINK =
  /https:\/\/github\.com\/apolenkov\/onec-ai-guide-site\/(blob|tree)\/main\/examples\/order-phone\/(config\/|start\/)?/gu;
/** The address of a repository on GitHub, as the links of the deck can take it. */
const REPOSITORY_ADDRESS = /^https:\/\/github\.com\/[A-Za-z0-9-]+\/(?!\.{1,2}$)[\w.-]+$/u;
/** The files of the phone deck, the only ones the setting changes. */
const EXAMPLE_FILES: ReadonlySet<string> = new Set([
  "phone.html",
  "phone-checks.html",
  "phone-ai.html",
  "phone-notes.js",
]);
/** What the deck shows as a path or a command, and what stands for it in the other repository. The first rule
 * takes the slide that names the version of the formatter: there it is kept apart from the entry point. */
const EXAMPLE_LABELS: readonly (readonly [RegExp, string])[] = [
  [/\/blob\/main\/check\.ts"(\s*)>check\.ts</gu, '/blob/main/check/core.ts"$1>check/core.ts<'],
  [/check\.ts вызывает предрелиз/gu, "check/core.ts закрепляет предрелиз"],
  // The other table of cases makes 18 sets; what is said of the run of 25.12.2026 stays.
  [/знает<br \/>16 случаев/gu, "знает<br />18 случаев"],
  [
    /адрес, 16 наборов; 25\.12\.2026 тест прошёл все 16 случаев/gu,
    "адрес; в репозитории по ссылкам 18 наборов. 25.12.2026 на примере курса тест прошёл все 16 случаев",
  ],
  [/адрес, 16 наборов/gu, "адрес, 18 наборов"],
  [
    /загрузка config\/ и start\/ из файлов/gu,
    "загрузка из файлов папки src/ на ветках main и track/ai",
  ],
  [/examples\/order-phone\/check\.ts/gu, "check.ts"],
  [/npm run check:order-phone/gu, "npm run check"],
  // Not a part of an address such as https://host/easystart/.
  [/(?<![\w./-])config\//gu, "src/"],
  [/(?<![\w./-])start\/((?:[^\s<>,;:()".]|\.(?=\w))*)/gu, "src/$1 (ветка track/ai)"],
];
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

/** The value of the setting without spaces and closing slashes; empty when the setting is not given. */
export function parseRepository(value = ""): string {
  const given = value.trim();
  if (given === "") return "";
  const address = given.replace(/(?<!\/)\/+$/u, "");
  if (!REPOSITORY_ADDRESS.test(address) || /\.git$/iu.test(address)) {
    throw new Error(
      `${EXAMPLE_SETTING} must look like https://github.com/<owner>/<repository> without .git, got: ${given}`,
    );
  }
  return address;
}

/** The page with its links to the example led to the other repository. */
export function pointExampleLinks(page: string, repository: string): string {
  return page.replace(EXAMPLE_LINK, (_link, kind: string, folder: string | undefined) => {
    const branch = folder === "start/" ? "track/ai" : "main";
    return `${repository}/${kind}/${branch}/${folder === undefined ? "" : "src/"}`;
  });
}

/** The text with its paths and commands named as the other repository has them. */
function pointExampleLabels(text: string): string {
  return EXAMPLE_LABELS.reduce((result, [from, to]) => result.replace(from, to), text);
}

/** Copies the course pages and compiles the deck browser scripts. */
export function buildLearningDeck(outputDir: string, exampleRepository = ""): void {
  const repository = parseRepository(exampleRepository);
  const target = resolve(outputDir);
  mkdirSync(target, { recursive: true });
  const place = (name: string, content: string): void => {
    const isPointed = repository !== "" && EXAMPLE_FILES.has(name);
    writeText(
      target,
      name,
      isPointed ? pointExampleLabels(pointExampleLinks(content, repository)) : content,
    );
  };
  SITE_FILES.forEach((name) => {
    place(name, readText(name));
  });
  courseResources().forEach((content, name) => {
    place(name, content);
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
  let repository: string;
  try {
    output = parseOutput(argv);
    repository = parseRepository(process.env[EXAMPLE_SETTING]);
  } catch (error: unknown) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(EXIT_USAGE);
  }
  buildLearningDeck(output, repository);
  console.log(`Built onec-learning course in ${resolve(output)}`);
}

if (import.meta.main) main(process.argv.slice(2));
