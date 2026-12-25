#!/usr/bin/env node
// Builds the published pages from the course sources (courses/ai-sdlc) and puts them in the repository root.
//   node scripts/build-site.ts            writes the built pages over the root files
//   node scripts/build-site.ts --check    fails when a root page differs from the build, or when a root page
//                                         is neither built nor listed as kept by hand in build-config.ts
// Both fail on a file or a text that may not be published (courses/ai-sdlc/site/publication/publication-guard.ts).
// The pages are built into a temporary folder and formatted with Prettier like every other file.
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { format, resolveConfig } from "prettier";

import { keptFiles, publishedExtensions } from "../courses/ai-sdlc/site/build-config.ts";
import { pageProblems } from "../courses/ai-sdlc/site/publication/publication-guard.ts";
import { courseResources } from "../courses/onec-learning/slides/build.ts";
import { listFiles, ROOT } from "./lib/site.ts";

const BUILDER = path.join(ROOT, "courses", "ai-sdlc", "site", "build.ts");
const FORMATTED = new Set([".html", ".css", ".js"]);
const SITE_FOLDERS = ["docs", "process", "styles", "templates", "training"];
/** Folders that hold working material, not pages: docs/gif/ keeps the HTML frames of the README
 *  GIF, so the check for orphan files must not expect them in the build (the task of 25.12.2026). */
const SOURCE_FOLDERS = ["docs/gif/"];
/** The learning course is published from its sources, so what its pages ask for is written next to them. */
const COURSE_FOLDER = "courses/onec-learning/slides";

function isSiteFile(file: string): boolean {
  return !file.includes("/") || SITE_FOLDERS.some((folder) => file.startsWith(`${folder}/`));
}

/** A built file as Prettier would leave it at its path from the root. */
async function formatted(file: string, bytes: Buffer): Promise<Buffer> {
  if (!FORMATTED.has(path.extname(file))) return bytes;
  const target = path.join(ROOT, file);
  const options = { ...(await resolveConfig(target)), filepath: target };
  return Buffer.from(await format(bytes.toString("utf8"), options));
}

/** The pages built into the folder and the files of the course, by their paths from the root. */
async function builtFiles(folder: string): Promise<Map<string, Buffer>> {
  const result = new Map<string, Buffer>();
  for (const file of await listFiles(publishedExtensions, folder)) {
    result.set(file, await formatted(file, await readFile(path.join(folder, file))));
  }
  for (const [name, text] of courseResources()) {
    const file = `${COURSE_FOLDER}/${name}`;
    result.set(file, await formatted(file, Buffer.from(text)));
  }
  return result;
}

async function build(): Promise<Map<string, Buffer>> {
  const folder = await mkdtemp(path.join(tmpdir(), "site-build-"));
  try {
    // The builder says on stderr why it refuses to publish.
    execFileSync("node", [BUILDER, folder], { stdio: ["ignore", "ignore", "inherit"] });
    return await builtFiles(folder);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

async function rootBytes(file: string): Promise<Buffer | undefined> {
  return readFile(path.join(ROOT, file)).catch(() => undefined);
}

async function differences(built: Map<string, Buffer>): Promise<string[]> {
  const problems: string[] = [];
  for (const [file, bytes] of built) {
    const current = await rootBytes(file);
    if (current === undefined) problems.push(`${file}: missing in the repository root`);
    else if (!current.equals(bytes)) problems.push(`${file}: differs from the build`);
  }
  return problems;
}

async function orphans(built: Map<string, Buffer>): Promise<string[]> {
  const present = await listFiles(publishedExtensions);
  return present
    .filter(
      (file) =>
        isSiteFile(file) &&
        !SOURCE_FOLDERS.some((folder) => file.startsWith(folder)) &&
        !built.has(file) &&
        !keptFiles.includes(file),
    )
    .map((file) => `${file}: not built from the course sources and not listed as kept by hand`);
}

async function write(built: Map<string, Buffer>): Promise<void> {
  for (const [file, bytes] of built) {
    await mkdir(path.dirname(path.join(ROOT, file)), { recursive: true });
    await writeFile(path.join(ROOT, file), bytes);
  }
  console.log(`Wrote ${String(built.size)} files to the repository root`);
}

// Pages kept by hand do not pass through the builder, so they are checked here.
async function keptProblems(): Promise<string[]> {
  const problems = await Promise.all(
    keptFiles.map(async (file) =>
      pageProblems(file, await readFile(path.join(ROOT, file), "utf8")),
    ),
  );
  return problems.flat();
}

const refused = await keptProblems();
if (refused.length > 0) throw new Error(`The site may not be published:\n${refused.join("\n")}`);
const built = await build();
if (process.argv.includes("--check")) {
  const problems = [...(await differences(built)), ...(await orphans(built))];
  problems.forEach((line) => {
    console.error(line);
  });
  if (problems.length > 0) process.exitCode = 1;
  else console.log(`The repository root matches the build of ${String(built.size)} files`);
} else {
  await write(built);
}
