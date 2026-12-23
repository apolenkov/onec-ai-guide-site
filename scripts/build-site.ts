#!/usr/bin/env node
// Builds the published pages from the course sources (courses/ai-sdlc) and puts them in the repository root.
//   node scripts/build-site.ts            writes the built pages over the root files
//   node scripts/build-site.ts --check    fails when a root page differs from the build, or when a root page
//                                         is neither built nor listed as kept by hand in build-config.ts
// Both fail on a file or a text that may not be published (courses/ai-sdlc/site/publication-guard.ts).
// The pages are built into a temporary folder and formatted with Prettier like every other file, except the
// files that .prettierignore keeps as they are built.
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { format, getFileInfo, resolveConfig } from "prettier";

import {
  keptFiles,
  keptFolders,
  publishedExtensions,
} from "../courses/ai-sdlc/site/build-config.ts";
import { pageProblems } from "../courses/ai-sdlc/site/publication-guard.ts";
import { listFiles, ROOT } from "./lib/site.ts";
import { withSoftHyphens } from "./lib/soft-hyphens.ts";

const BUILDER = path.join(ROOT, "courses", "ai-sdlc", "site", "build.ts");
const PRETTIER_IGNORE = path.join(ROOT, ".prettierignore");
const FORMATTED = new Set([".html", ".css", ".js", ".md", ".json"]);
// In the root itself these kinds are repository files, not parts of the site.
const REPOSITORY_EXTENSIONS = new Set([".csv", ".md"]);
const SITE_FOLDERS = ["docs", "process", "styles", "templates", "training"];

function isRootOnly(file: string): boolean {
  return keptFiles.includes(file) || keptFolders.some((folder) => file.startsWith(folder));
}

function isSiteFile(file: string): boolean {
  const topLevel = !file.includes("/") && !REPOSITORY_EXTENSIONS.has(path.extname(file));
  return topLevel || SITE_FOLDERS.some((folder) => file.startsWith(`${folder}/`));
}

/** The built pages as Prettier would leave them; a map from the path in the root to the text. */
async function formatted(folder: string, files: readonly string[]): Promise<Map<string, Buffer>> {
  const result = new Map<string, Buffer>();
  for (const file of files) {
    const target = path.join(ROOT, file);
    const source = await readFile(path.join(folder, file));
    const bytes =
      path.extname(file) === ".html"
        ? Buffer.from(withSoftHyphens(source.toString("utf8")))
        : source;
    const info = await getFileInfo(target, { ignorePath: PRETTIER_IGNORE });
    const keep = info.ignored || !FORMATTED.has(path.extname(file));
    const options = { ...(await resolveConfig(target)), filepath: target };
    result.set(file, keep ? bytes : Buffer.from(await format(bytes.toString("utf8"), options)));
  }
  return result;
}

async function build(): Promise<Map<string, Buffer>> {
  const folder = await mkdtemp(path.join(tmpdir(), "site-build-"));
  try {
    // The builder says on stderr why it refuses to publish.
    execFileSync("node", [BUILDER, folder], { stdio: ["ignore", "ignore", "inherit"] });
    return await formatted(folder, await listFiles(publishedExtensions, folder));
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
    .filter((file) => isSiteFile(file) && !built.has(file) && !isRootOnly(file))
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
