#!/usr/bin/env node
// Records the local downloads as the next release, before it is published:
//   node scripts/prepare-release.ts guide-pdf-20261231
// Writes the tag and the SHA-256 digests to scripts/pdf-release.json and moves the release links in
// the sources to the tag. Run npm run build:site afterwards. Nothing is uploaded.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { parseManifest } from "./check-downloads.ts";
import { ROOT } from "./lib/site.ts";
import {
  digest,
  type DownloadRelease,
  localBytes,
  readRelease,
  RELEASE_PATH,
  releaseUrl,
} from "./restore-pdf.ts";

const UTF8 = "utf8";
const TAG = /^guide-pdf-\d{8}(-\d+)?$/;
// The files kept by hand that link the release; build:site carries the links to the built pages.
const LINKING_SOURCES = [
  "README.md",
  "404.html",
  "courses/ai-sdlc/docs/reading-map.md",
  "courses/ai-sdlc/site/pages/overview.html",
  "courses/ai-sdlc/slides/training/briefing.html",
];

async function localDigest(root: string, file: string): Promise<string> {
  const bytes = await localBytes(path.join(root, file));
  if (bytes === null) throw new Error(`${file}: no local file; restore, print or build it first`);
  return digest(bytes);
}

/** The digests of all listed downloads; an archived file must keep its released digest. */
async function localFiles(
  root: string,
  current: DownloadRelease,
): Promise<DownloadRelease["files"]> {
  const facts = await readFile(path.join(root, "scripts/download-facts.json"), UTF8);
  const { editions, archived } = parseManifest(facts);
  const files: Record<string, string> = {};
  for (const file of [...editions.flatMap((edition) => edition.downloads), ...archived.files]) {
    files[file] = await localDigest(root, file);
  }
  const changed = archived.files.find((file) => files[file] !== current.files[file]);
  if (changed !== undefined) throw new Error(`${changed}: an archived file must not change`);
  return files;
}

async function movedLinks(root: string, file: string, urls: readonly [string, string]) {
  const source = await readFile(path.join(root, file), UTF8);
  if (!source.includes(urls[0])) throw new Error(`${file}: no link to ${urls[0]}`);
  return { file, text: source.replaceAll(urls[0], urls[1]) };
}

/** Writes the manifest and the links of release `tag`; returns the files that differ from the current one. */
export async function prepareRelease(tag: string, root = ROOT): Promise<readonly string[]> {
  if (!TAG.test(tag)) throw new Error(`"${tag}" is not a tag like guide-pdf-20261231`);
  const current = await readRelease(root);
  const files = await localFiles(root, current);
  const urls = [releaseUrl(current.tag), releaseUrl(tag)] as const;
  // Everything is read and checked before the first write, so a failure leaves the tree as it was.
  const sources = await Promise.all(LINKING_SOURCES.map((file) => movedLinks(root, file, urls)));
  for (const { file, text } of sources) await writeFile(path.join(root, file), text);
  await writeFile(path.join(root, RELEASE_PATH), `${JSON.stringify({ tag, files }, null, 2)}\n`);
  return Object.keys(files).filter((file) => files[file] !== current.files[file]);
}

if (import.meta.main) {
  const tag = process.argv[2] ?? "";
  const changed = await prepareRelease(tag);
  console.log(`${tag}: ${changed.length > 0 ? changed.join(", ") : "no file"} changed.`);
}
