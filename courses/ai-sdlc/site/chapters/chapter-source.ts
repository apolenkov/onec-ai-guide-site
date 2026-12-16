/*
 * allow-cyrillic: quotes the Russian chapter headings the code searches.
 * A chapter close to the 20 000-byte file limit continues in files named by their topic
 * next to it, linked from the "Продолжение главы" section. The build joins them back into
 * the original text, so published pages and anchors do not change. The join drops only what serves readers of the
 * sources on GitHub: the chapter's closing "Продолжение главы" section (links to its
 * continuation and copies of the reference definitions the first file uses) and, in
 * each continuation, the "Начало главы" link and the title. Anything else in these
 * places stops the build, and so does a reference link of the first file that GitHub,
 * showing the file alone, would not resolve as the joined chapter does.
 * Inspect the joined text directly:
 *   npm run chapter:onec -- docs/<folder>/<chapter>.md
 */

import fs from "node:fs/promises";
import path from "node:path";

import MarkdownIt, { type Env } from "markdown-it";

const continuationHeading = "\n## Продолжение главы\n";
const continuationHeader =
  /^(?:\[Начало главы\]\([^)]+\)\n\n# [^\n]+|# [^\n]+\n\n\[Начало главы\]\([^)]+\))\n\n$/u;
const continuationLink = /^- \[[^\]]+\]\(([^)#\s]+)#[^)\s]+\)$/u;
const referenceDefinition = /^\[[^\]]+\]: \S/u;
// Reference links resolve as in the site build, which uses markdown-it as well.
const markdown = new MarkdownIt({ html: false, linkify: true });

/** A continuation file of a chapter: its path under the project root and its text. */
export interface ChapterPart {
  path: string;
  text: string;
}

/** allow-cyrillic: quotes the heading literal the code searches. Where the "Продолжение главы" section starts; a chapter with continuation files must have it. */
function sectionStart(source: string, text: string): number {
  const start = text.indexOf(continuationHeading);
  if (start < 0)
    throw new Error(`${source} has continuation files but no "Продолжение главы" section`);
  return start;
}

/** What a continuation file adds to the chapter: its text from its first section. */
function partBody(part: ChapterPart): string {
  const body = part.text.search(/^#{2,6} /mu);
  const fits =
    body >= 0 && continuationHeader.test(part.text.slice(0, body)) && part.text.endsWith("\n");
  if (!fits) {
    throw new Error(
      `${part.path} must start with "[Начало главы](…)", a "# " title and a "## " or deeper section, and end with a newline`,
    );
  }
  return part.text.slice(body);
}

/** A line the section may not hold: only links to the continuation and exact copies of its definitions stay. */
function strayLine(line: string, partNames: Set<string>, partLines: Set<string>): boolean {
  const target = continuationLink.exec(line)?.[1];
  const linked = target !== undefined && partNames.has(target);
  const copied = referenceDefinition.test(line) && partLines.has(line);
  return line !== "" && !linked && !copied;
}

function checkSection(source: string, section: string, parts: readonly ChapterPart[]): void {
  const partNames = new Set(parts.map((part) => path.posix.basename(part.path)));
  const partLines = new Set(parts.flatMap((part) => part.text.split("\n")));
  const stray = section.split("\n").find((line) => strayLine(line, partNames, partLines));
  if (stray !== undefined) {
    throw new Error(
      `"Продолжение главы" in ${source} may hold only links to its continuation and exact copies of its reference definitions: ${stray}`,
    );
  }
}

/** The references a text defines, found the way the site build finds them. */
function referencesOf(text: string): Env["references"] {
  const env: Env = {};
  markdown.parse(text, env);
  return env.references;
}

/** The first file of a chapter rendered with the references that `text` defines. */
function renderWithReferences(firstPart: string, text: string): string {
  return markdown.render(firstPart, { references: { ...referencesOf(text) } });
}

/** The first file alone, as GitHub shows it, must render as its part of the joined chapter. */
function checkRendersAlone(source: string, text: string, joined: string): void {
  const firstPart = text.slice(0, text.indexOf(continuationHeading));
  if (renderWithReferences(firstPart, text) !== renderWithReferences(firstPart, joined)) {
    throw new Error(
      `${source} renders differently alone than in the joined chapter: copy the reference definitions it uses from the continuation into "Продолжение главы" exactly`,
    );
  }
}

/** Joins the first file of a chapter and its continuation files into the original text; throws when they do not fit. */
export function joinChapter(source: string, text: string, parts: readonly ChapterPart[]): string {
  if (parts.length === 0) return text;
  const end = sectionStart(source, text);
  const joined = text.slice(0, end + 1) + parts.map(partBody).join("");
  checkSection(source, text.slice(end + continuationHeading.length), parts);
  checkRendersAlone(source, text, joined);
  return joined;
}

/** allow-cyrillic: quotes the heading literal the code searches. The continuation files named by the links of the "Продолжение главы" section of `text`. */
function continuationTargets(source: string, text: string): string[] {
  const start = text.indexOf(continuationHeading);
  if (start < 0) return [];
  const section = text.slice(start + continuationHeading.length);
  const targets = section.split("\n").flatMap((line) => {
    const target = continuationLink.exec(line)?.[1];
    return target === undefined ? [] : [target];
  });
  return [...new Set(targets)].map((target) =>
    path.posix.normalize(path.posix.join(path.posix.dirname(source), target)),
  );
}

export async function chapterParts(projectRoot: string, source: string): Promise<string[]> {
  const text = await fs.readFile(path.join(projectRoot, source), "utf8");
  return continuationTargets(source, text);
}

export async function readChapter(projectRoot: string, source: string): Promise<string> {
  const text = await fs.readFile(path.join(projectRoot, source), "utf8");
  const parts = await Promise.all(
    (await chapterParts(projectRoot, source)).map(async (part) => ({
      path: part,
      text: await fs.readFile(path.join(projectRoot, part), "utf8"),
    })),
  );
  return joinChapter(source, text, parts);
}

async function main(): Promise<void> {
  const [source] = process.argv.slice(2);
  if (!source) {
    console.error("Usage: npm run chapter:onec -- docs/<folder>/<chapter>.md");
    process.exit(2);
  }
  process.stdout.write(await readChapter(path.resolve(import.meta.dirname, "..", ".."), source));
}

if (import.meta.main) await main();
