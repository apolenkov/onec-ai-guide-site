#!/usr/bin/env node
// Builds the public site: node courses/ai-sdlc/site/build.ts <empty-output-directory>
// Layers: build-config (data) → chapter-pages, landing, chapter-links (pure) → this file (files) → main().

import fs from "node:fs/promises";
import path from "node:path";
import { BROWSER_SOURCE, toBrowserJs } from "../../../tools/browser.ts";
import { fillData } from "../slides/data-tokens.ts";
import { chapters, copiedFiles, outputForSource } from "./build-config.ts";
import type { Anchor } from "./chapter-links.ts";
import {
  paginateChapter,
  renderChapter,
  type Edition,
  type Page,
} from "./chapter-pages.ts";
import { chapterParts, readChapter } from "./chapter-source.ts";
import { composeLanding, type LandingSources } from "./landing.ts";

// Documents (docs/), decks (slides/) and the site (site/) live in one subject folder.
const subjectRoot = path.resolve(import.meta.dirname, "..");

async function ensureEmptyOutput(directory: string): Promise<void> {
  await fs.mkdir(directory, { recursive: true });
  const entries = await fs.readdir(directory);
  if (entries.length !== 0) {
    throw new Error(`Output directory must be empty: ${directory}`);
  }
}

async function readLandingSources(root: string): Promise<LandingSources> {
  const read = (name: string) =>
    fs.readFile(path.join(root, "site", name), "utf8");
  const [
    overview,
    overviewFigure,
    overviewWork,
    atlas,
    practice,
    lessonExample,
    lessonChoice,
    lessonProject,
  ] = await Promise.all([
    read("overview.html"),
    read("overview-figure.html"),
    read("overview-work.html"),
    read("atlas.html"),
    read("practice.html"),
    read("lesson-example.html"),
    read("lesson-choice.html"),
    read("lesson-project.html"),
  ]);
  return {
    overview,
    overviewFigure,
    overviewWork,
    atlas,
    practice,
    lessonExample,
    lessonChoice,
    lessonProject,
  };
}

/** Every page of the site made from the texts of the subject; copied files are not among them. */
export async function buildPages(root: string): Promise<Page[]> {
  const editions: Edition[] = [];
  const chapterAnchors = new Map<string, Map<string, Anchor>>();
  for (const [source, output, title] of chapters) {
    const edition = paginateChapter(
      source,
      output,
      title,
      await readChapter(root, source),
    );
    chapterAnchors.set(source, edition.anchors);
    for (const part of await chapterParts(root, source))
      chapterAnchors.set(part, edition.anchors);
    editions.push(edition);
  }
  return [
    ...editions.flatMap((edition) =>
      renderChapter(edition, chapterAnchors, outputForSource),
    ),
    ...composeLanding(await readLandingSources(root)),
  ];
}

async function writeFileIn(
  directory: string,
  output: string,
  content: string | Buffer,
) {
  const outputPath = path.join(directory, output);
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, content);
}

async function copyFiles(root: string, directory: string): Promise<void> {
  for (const [source, output] of copiedFiles) {
    const inputPath = path.join(root, source);
    // Browser code is written in TypeScript and published as the script the pages load.
    if (BROWSER_SOURCE.test(source))
      await writeFileIn(
        directory,
        output,
        toBrowserJs(await fs.readFile(inputPath, "utf8")),
      );
    // Copied pages carry numbers from data/ as {{file.key}} marks; other files are copied as they are.
    else if (source.endsWith(".html"))
      await writeFileIn(
        directory,
        output,
        fillData(await fs.readFile(inputPath, "utf8")),
      );
    else await writeFileIn(directory, output, await fs.readFile(inputPath));
  }
}

async function main(): Promise<void> {
  const outputRoot = process.argv[2];
  if (!outputRoot) {
    console.error(
      "Usage: node courses/ai-sdlc/site/build.ts <empty-output-directory>",
    );
    process.exit(2);
  }
  const directory = path.resolve(outputRoot);
  await ensureEmptyOutput(directory);
  for (const { output, html } of await buildPages(subjectRoot))
    await writeFileIn(directory, output, html);
  await copyFiles(subjectRoot, directory);
  console.log(`Built public site in ${directory}`);
}

if (import.meta.main) await main();
