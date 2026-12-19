// Restores the released PDF editions and checks their SHA-256 digests against the release manifest.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { REPOSITORY_URL, ROOT } from "./lib/site.ts";
import release from "./pdf-release.json" with { type: "json" };

const DOWNLOAD_TIMEOUT_MS = 30_000;
const UTF8 = "utf8";
const PDF_PATH = /^(docs|downloads|training)\/[a-z-]+\.pdf$/;
// The pages that must link every PDF; the course map (index.html) lists the files, the archived map is not on it.
const INDEX_PAGES = ["README.md", "404.html"];
const MAP_PAGE = "index.html";
const ARCHIVED = "downloads/";

function readErrorCode(error: unknown): string | undefined {
  if (error instanceof Error && "code" in error && typeof error.code === "string") {
    return error.code;
  }
  return undefined;
}

async function localBytes(target: string): Promise<Buffer | null> {
  return readFile(target).catch((error: unknown) => {
    if (readErrorCode(error) !== "ENOENT") throw error;
    return null;
  });
}

function digest(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function expectedPages(file: string): readonly string[] {
  const training = file.startsWith("training/") ? ["training/briefing.html"] : [];
  const map = file.startsWith(ARCHIVED) ? [] : [MAP_PAGE];
  return [...INDEX_PAGES, ...map, ...training];
}

async function checkLinksInPages(url: string, file: string): Promise<void> {
  for (const page of expectedPages(file)) {
    const source = await readFile(path.join(ROOT, page), UTF8);
    if (!source.includes(url)) throw new Error(`${page}: missing ${url}`);
  }
}

async function fetchBytes(url: string): Promise<Buffer> {
  const response = await fetch(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`${url}: HTTP ${String(response.status)}`);
  return Buffer.from(await response.arrayBuffer());
}

async function restoreFile(file: string, expected: string, base: string): Promise<void> {
  if (!PDF_PATH.test(file)) throw new Error(`Unexpected PDF path: ${file}`);
  const target = path.join(ROOT, file);
  const url = base + path.basename(file);
  const local = await localBytes(target);
  const bytes = local ?? (await fetchBytes(url));
  if (digest(bytes) !== expected) {
    throw new Error(`${file}: SHA-256 differs from the PDF release manifest`);
  }
  if (local === null) {
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, bytes, { flag: "wx" });
  }
  await checkLinksInPages(url, file);
}

const base = `${REPOSITORY_URL}releases/download/${release.tag}/`;
for (const [file, expected] of Object.entries(release.files)) {
  await restoreFile(file, expected, base);
}
