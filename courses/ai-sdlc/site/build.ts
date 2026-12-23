// Builds the public site: npm run build:site -- <empty-output-directory>
// Layers: course-pages, build-config (data) → chapter-pages, landing, chapter-links (pure) → this file (files) → main().

import fs from "node:fs/promises";
import path from "node:path";

import { BROWSER_SOURCE, toBrowserJs } from "../../../tools/lib/browser.ts";
import { fillData } from "../slides/data-tokens.ts";
import { type Chapter, chapters, copiedFiles, outputForSource } from "./build-config.ts";
import type { Anchor } from "./chapters/chapter-links.ts";
import {
  checkTitle,
  type Edition,
  markdown,
  type Page,
  parseChapter,
  renderChapter,
} from "./chapters/chapter-pages.ts";
import { chapterParts, readChapter } from "./chapters/chapter-source.ts";
import { markCheckLists } from "./chapters/check-lists.ts";
import { fillTitles, homePage } from "./course-pages.ts";
import { guidePages } from "./guide/guide-pages.ts";
import { composeLanding, type LandingSources } from "./landing.ts";
import { movedPages } from "./moved-pages.ts";
import { fillFacts } from "./page-facts.ts";
import { publicationProblems } from "./publication-guard.ts";
import { fillSnippets, readSnippets, type Snippets } from "./snippets.ts";
import { renderTemplatePages } from "./template-pages.ts";

// Documents (docs/), decks (slides/) and the site (site/) live in one subject folder.
const subjectRoot = path.resolve(import.meta.dirname, "..");
// Self-check answers in chapters are closed HTML details; chapter sources keep no other raw HTML.
markdown.set({ html: true });

async function ensureEmptyOutput(directory: string): Promise<void> {
  await fs.mkdir(directory, { recursive: true });
  const entries = await fs.readdir(directory);
  if (entries.length !== 0) {
    throw new Error(`Output directory must be empty: ${directory}`);
  }
}

/** Pages kept as HTML carry numbers from data/ as {{file.key}}, names of pages as [[name:…]], facts as comments. */
function fillPage(html: string): string {
  return fillFacts(fillTitles(fillData(html)));
}

async function readLandingSources(root: string, snippets: Snippets): Promise<LandingSources> {
  const read = async (name: string) => {
    const html = await fs.readFile(path.join(root, "site", "pages", name), "utf8");
    return fillSnippets(fillPage(html), snippets);
  };
  return {
    overview: await read("overview.html"),
    overviewFigure: await read("overview-figure.html"),
    atlas: await read("atlas.html"),
    practice: await read("practice.html"),
    lessonExample: await read("lesson-example.html"),
    lessonChoice: await read("lesson-choice.html"),
    lessonProject: await read("lesson-project.html"),
  };
}

/** A parsed chapter, with the files its continuation is written in. */
interface ReadChapter {
  edition: Edition;
  parts: string[];
}

async function loadChapter(
  root: string,
  [source, output, title]: Chapter,
  snippets: Snippets,
): Promise<ReadChapter> {
  const text = fillSnippets(await readChapter(root, source), snippets);
  checkTitle(source, markdown.parse(text, { source, output }), title);
  const edition = parseChapter({ source, output, title, text });
  return {
    edition: { ...edition, bodyTokens: markCheckLists(edition.bodyTokens) },
    parts: await chapterParts(root, source),
  };
}

/**
 * Every page of the course made from the texts of the subject; copied files and the pages at former addresses
 * are not among them.
 */
export async function buildPages(root: string): Promise<Page[]> {
  const snippets = await readSnippets(root);
  const loaded = await Promise.all(chapters.map((chapter) => loadChapter(root, chapter, snippets)));
  // A link to a chapter or to a file of its continuation lands in the anchors of the chapter.
  const chapterAnchors = new Map(
    loaded.flatMap(({ edition, parts }) =>
      [edition.source, ...parts].map((source): [string, Map<string, Anchor>] => [
        source,
        edition.anchors,
      ]),
    ),
  );
  return [
    ...loaded.map(({ edition }) => renderChapter(edition, { chapterAnchors, outputForSource })),
    ...(await renderTemplatePages(root, { chapterAnchors, outputForSource })),
    // The guide has its own home page; the former one stays only as a source until the old pages are removed.
    ...composeLanding(await readLandingSources(root, snippets)).filter(
      ({ output }) => output !== homePage.output,
    ),
    ...guidePages(),
  ];
}

async function writeFileIn(directory: string, output: string, content: string | Buffer) {
  const outputPath = path.join(directory, output);
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, content);
}

/** A copied file as it is published. */
export async function readCopied(root: string, source: string): Promise<string | Buffer> {
  const inputPath = path.join(root, source);
  // Browser code is written in TypeScript and published as the script the pages load.
  if (BROWSER_SOURCE.test(source)) return toBrowserJs(await fs.readFile(inputPath, "utf8"));
  // Copied pages carry the same marks as the landing parts; other files are copied as they are.
  if (source.endsWith(".html")) return fillPage(await fs.readFile(inputPath, "utf8"));
  return fs.readFile(inputPath);
}

async function copyFiles(root: string, directory: string): Promise<void> {
  await Promise.all(
    copiedFiles.map(async ([source, output]) =>
      writeFileIn(directory, output, await readCopied(root, source)),
    ),
  );
}

/** Builds the site of the subject into an empty folder; fails on anything that may not be published. */
export async function buildSite(root: string, directory: string): Promise<void> {
  await ensureEmptyOutput(directory);
  const pages = await buildPages(root);
  await Promise.all(
    [...pages, ...movedPages(pages)].map(({ output, html }) =>
      writeFileIn(directory, output, html),
    ),
  );
  await copyFiles(root, directory);
  const problems = await publicationProblems(directory);
  if (problems.length > 0) {
    throw new Error(`The site may not be published:\n${problems.join("\n")}`);
  }
}

async function main(): Promise<void> {
  const outputRoot = process.argv[2];
  if (!outputRoot) {
    console.error("Usage: npm run build:site -- <empty-output-directory>");
    process.exit(2);
  }
  const directory = path.resolve(outputRoot);
  await buildSite(subjectRoot, directory);
  console.log(`Built public site in ${directory}`);
}

if (import.meta.main) await main();
