#!/usr/bin/env node
// Builds the published pages from the course sources (courses/ai-sdlc) and puts them in the repository root.
//   node scripts/build-site.ts            writes the built pages over the root files
//   node scripts/build-site.ts --check    fails when a root page differs from the build, or when a root page
//                                         is neither built nor listed as kept by hand in build-config.ts
// Both fail on a file or a text that may not be published (courses/ai-sdlc/site/publication/publication-guard.ts).
// The pages are built into a temporary folder and formatted with Prettier like every other file.
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { format, resolveConfig } from "prettier";

import { keptFiles, publishedExtensions } from "../courses/ai-sdlc/site/build-config.ts";
import { pageProblems } from "../courses/ai-sdlc/site/publication/publication-guard.ts";
import { listFiles, ROOT, toPosix } from "./lib/site.ts";

const BUILDER = path.join(ROOT, "courses", "ai-sdlc", "site", "build.ts");
const FORMATTED = new Set([".html", ".css", ".js"]);
/** The course left the repository; its folder holds only the pages that lead to the example on GitHub. */
const COURSE_FOLDER = "courses/onec-learning";
const SITE_FOLDERS = ["docs", "process", "styles", "templates", "training", COURSE_FOLDER];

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

/** Every built file in the folder, whatever folders it lies in: the folder holds only what the builder wrote. */
async function builtFiles(folder: string): Promise<Map<string, Buffer>> {
  const result = new Map<string, Buffer>();
  const entries = await readdir(folder, { recursive: true, withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && publishedExtensions.includes(path.extname(entry.name)))
    .map((entry) => toPosix(path.relative(folder, path.join(entry.parentPath, entry.name))));
  for (const file of files) {
    result.set(file, await formatted(file, await readFile(path.join(folder, file))));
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
  const course = await listFiles(publishedExtensions, path.join(ROOT, COURSE_FOLDER));
  return [...present, ...course.map((file) => `${COURSE_FOLDER}/${file}`)]
    .filter((file) => isSiteFile(file) && !built.has(file) && !keptFiles.includes(file))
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
