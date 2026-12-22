#!/usr/bin/env node
// Restores the released PDF and PowerPoint editions and checks their SHA-256 digests against the
// release manifest. A file that is already here is not downloaded, so a branch passes with the
// digests of a release that is not published yet.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { isRecord } from "./lib/json.ts";
import { REPOSITORY_URL, ROOT } from "./lib/site.ts";

export interface DownloadRelease {
  readonly tag: string;
  readonly files: Readonly<Record<string, string>>;
}

export const RELEASE_PATH = "scripts/pdf-release.json";

const DOWNLOAD_TIMEOUT_MS = 30_000;
const UTF8 = "utf8";
const DOWNLOAD_PATH = /^(docs|downloads|training)\/[a-z-]+\.(pdf|pptx)$/;
const FALLBACK_PAGE = "404.html";
// The pages that must link every PDF. The course map and the reading map list the files, the archived map is not on them.
const INDEX_PAGES = ["README.md", FALLBACK_PAGE];
const MAP_PAGE = "index.html";
export const READING_MAP = "courses/ai-sdlc/docs/reading-map.md";
const ARCHIVED = "downloads/";

function readErrorCode(error: unknown): string | undefined {
  if (error instanceof Error && "code" in error && typeof error.code === "string") {
    return error.code;
  }
  return undefined;
}

export async function localBytes(target: string): Promise<Buffer | null> {
  return readFile(target).catch((error: unknown) => {
    if (readErrorCode(error) !== "ENOENT") throw error;
    return null;
  });
}

export function digest(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

/** The address of the release files, up to the file name. */
export function releaseUrl(tag: string): string {
  return `${REPOSITORY_URL}releases/download/${tag}/`;
}

export async function readRelease(root: string): Promise<DownloadRelease> {
  const value: unknown = JSON.parse(await readFile(path.join(root, RELEASE_PATH), UTF8));
  if (!isRecord(value) || typeof value.tag !== "string" || !isRecord(value.files)) {
    throw new Error(`${RELEASE_PATH} must contain a tag and files`);
  }
  const files: Record<string, string> = {};
  for (const [file, sha256] of Object.entries(value.files)) files[file] = String(sha256);
  return { tag: value.tag, files };
}

function expectedPages(file: string): readonly string[] {
  // The pages offer the PDFs; the PowerPoint copy is reached from the fallback of its old address and the reading map.
  if (file.endsWith(".pptx")) return [FALLBACK_PAGE, READING_MAP];
  const training = file.startsWith("training/") ? ["training/briefing.html"] : [];
  const map = file.startsWith(ARCHIVED) ? [] : [MAP_PAGE, READING_MAP];
  return [...INDEX_PAGES, ...map, ...training];
}

async function checkLinksInPages(root: string, url: string, file: string): Promise<void> {
  for (const page of expectedPages(file)) {
    const source = await readFile(path.join(root, page), UTF8);
    if (!source.includes(url)) throw new Error(`${page}: missing ${url}`);
  }
}

async function fetchBytes(url: string): Promise<Buffer> {
  const response = await fetch(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`${url}: HTTP ${String(response.status)}`);
  return Buffer.from(await response.arrayBuffer());
}

async function restoreFile(root: string, release: DownloadRelease, file: string): Promise<void> {
  if (!DOWNLOAD_PATH.test(file)) throw new Error(`Unexpected download path: ${file}`);
  const target = path.join(root, file);
  const url = releaseUrl(release.tag) + path.basename(file);
  const local = await localBytes(target);
  const bytes = local ?? (await fetchBytes(url));
  if (digest(bytes) !== release.files[file]) {
    throw new Error(`${file}: SHA-256 differs from ${RELEASE_PATH}`);
  }
  if (local === null) {
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, bytes, { flag: "wx" });
  }
  await checkLinksInPages(root, url, file);
}

/** Checks every file of the release manifest under root and downloads the missing ones. */
export async function restoreRelease(root = ROOT): Promise<void> {
  const release = await readRelease(root);
  for (const file of Object.keys(release.files)) await restoreFile(root, release, file);
}

if (import.meta.main) await restoreRelease();
