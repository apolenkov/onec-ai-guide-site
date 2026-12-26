// Сборка в пустую папку — node courses/ai-sdlc/site/build.ts <empty-output-directory>.

import fs from "node:fs/promises";
import path from "node:path";

import { BROWSER_SOURCE, toBrowserJs } from "../../../tools/lib/browser.ts";
import { copiedFiles } from "./build-config.ts";
import { processTitleStyles } from "./guide/components/diagrams/process.ts";
import type { Page } from "./guide/components/layout.ts";
import { guidePages } from "./guide/guide-pages.ts";
import { movedPages } from "./publication/moved-pages.ts";
import { publicationProblems } from "./publication/publication-guard.ts";

async function ensureEmptyOutput(directory: string): Promise<void> {
  await fs.mkdir(directory, { recursive: true });
  const entries = await fs.readdir(directory);
  if (entries.length !== 0) {
    throw new Error(`Output directory must be empty: ${directory}`);
  }
}

export function buildPages(): Page[] {
  return [...guidePages(), ...movedPages()];
}

async function writeFileIn(
  directory: string,
  output: string,
  content: string | Buffer,
): Promise<void> {
  const outputPath = path.join(directory, output);
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, content);
}

/** Скрипты пишем на TypeScript, а публикуем как JavaScript. */
async function readCopied(source: string): Promise<string | Buffer> {
  const inputPath = path.join(import.meta.dirname, source);
  if (BROWSER_SOURCE.test(source)) return toBrowserJs(await fs.readFile(inputPath, "utf8"));
  if (source === "guide/styles/process.css") {
    return `${await fs.readFile(inputPath, "utf8")}\n${processTitleStyles()}\n`;
  }
  return fs.readFile(inputPath);
}

/** Перед публикацией проверяем содержимое файлов. */
export async function buildSite(directory: string, pages = buildPages()): Promise<void> {
  await ensureEmptyOutput(directory);
  await Promise.all(pages.map(({ output, html }) => writeFileIn(directory, output, html)));
  await Promise.all(
    copiedFiles.map(async ([source, output]) =>
      writeFileIn(directory, output, await readCopied(source)),
    ),
  );
  const problems = await publicationProblems(directory);
  if (problems.length > 0) {
    throw new Error(`The site may not be published:\n${problems.join("\n")}`);
  }
}

async function main(): Promise<void> {
  const outputRoot = process.argv[2];
  if (!outputRoot) {
    console.error("Usage: node courses/ai-sdlc/site/build.ts <empty-output-directory>");
    process.exit(2);
  }
  const directory = path.resolve(outputRoot);
  await buildSite(directory);
  console.log(`Built public site in ${directory}`);
}

if (import.meta.main) await main();
