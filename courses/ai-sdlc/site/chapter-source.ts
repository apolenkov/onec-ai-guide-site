// A chapter close to the 20 000-byte file limit continues in <chapter>-part-<n>.md
// files next to it. The build joins them back into the original text, so published
// pages and anchors do not change. The join drops only what serves readers of the
// sources on GitHub: the chapter's closing "Продолжение главы" section (links to its
// continuation and copies of the reference definitions the first file uses) and, in
// each continuation, the "Начало главы" link and the title. Anything else in these
// places stops the build, and so does a reference link of the first file that GitHub,
// showing the file alone, would not resolve as the joined chapter does.
// Inspect the joined text directly:
//   node courses/ai-sdlc/site/chapter-source.ts docs/<chapter>.md

import fs from "node:fs/promises";
import path from "node:path";
import MarkdownIt, { type Env } from "markdown-it";

const continuationHeading = "\n## Продолжение главы\n";
const continuationHeader = /^\[Начало главы\]\([^)]+\)\n\n# [^\n]+\n\n$/u;
const continuationLink = /^- \[[^\]]+\]\(([^)#\s]+)#[^)\s]+\)$/u;
const referenceDefinition = /^\[[^\]]+\]: \S/u;
// Reference links resolve as in the site build, which uses markdown-it as well.
const markdown = new MarkdownIt({ html: false, linkify: true });

/** A continuation file of a chapter: its path under the project root and its text. */
export interface ChapterPart {
  path: string;
  text: string;
}

/** Joins the first file of a chapter and its continuation files into the original text; throws when they do not fit. */
export function joinChapter(
  source: string,
  text: string,
  parts: readonly ChapterPart[],
): string {
  if (parts.length === 0) return text;
  const end = text.indexOf(continuationHeading);
  if (end < 0)
    throw new Error(
      `${source} has continuation files but no "Продолжение главы" section`,
    );
  let joined = text.slice(0, end + 1);
  const partLines = new Set<string>();
  for (const part of parts) {
    const body = part.text.search(/^## /mu);
    if (
      body < 0 ||
      !continuationHeader.test(part.text.slice(0, body)) ||
      !part.text.endsWith("\n")
    ) {
      throw new Error(
        `${part.path} must start with "[Начало главы](…)", a "# " title and a "## " section, and end with a newline`,
      );
    }
    for (const line of part.text.split("\n")) partLines.add(line);
    joined += part.text.slice(body);
  }
  const partNames = new Set(
    parts.map((part) => path.posix.basename(part.path)),
  );
  for (const line of text.slice(end + continuationHeading.length).split("\n")) {
    const target = continuationLink.exec(line)?.[1];
    const linked = target !== undefined && partNames.has(target);
    const copied = referenceDefinition.test(line) && partLines.has(line);
    if (line && !linked && !copied) {
      throw new Error(
        `"Продолжение главы" in ${source} may hold only links to its continuation and exact copies of its reference definitions: ${line}`,
      );
    }
  }
  // The first file alone, as GitHub shows it, must render as its part of the joined chapter.
  const own: Env = {};
  const chapter: Env = {};
  markdown.parse(text, own);
  markdown.parse(joined, chapter);
  const firstPart = text.slice(0, end);
  const alone = markdown.render(firstPart, {
    references: { ...own.references },
  });
  if (
    alone !==
    markdown.render(firstPart, { references: { ...chapter.references } })
  ) {
    throw new Error(
      `${source} renders differently alone than in the joined chapter: copy the reference definitions it uses from the continuation into "Продолжение главы" exactly`,
    );
  }
  return joined;
}

export async function chapterParts(
  projectRoot: string,
  source: string,
): Promise<string[]> {
  const directory = path.posix.dirname(source);
  const stem = path.posix.basename(source, ".md");
  const parts: [number: number, part: string][] = [];
  for (const name of await fs.readdir(path.join(projectRoot, directory))) {
    const match = /^(.+)-part-(\d+)\.md$/u.exec(name);
    if (match?.[1] === stem)
      parts.push([Number(match[2]), path.posix.join(directory, name)]);
  }
  return parts.sort((a, b) => a[0] - b[0]).map(([, part]) => part);
}

export async function readChapter(
  projectRoot: string,
  source: string,
): Promise<string> {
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
    console.error(
      "Usage: node courses/ai-sdlc/site/chapter-source.ts docs/<chapter>.md",
    );
    process.exit(2);
  }
  process.stdout.write(
    await readChapter(path.resolve(import.meta.dirname, ".."), source),
  );
}

if (import.meta.main) await main();
