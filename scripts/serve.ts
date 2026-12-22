#!/usr/bin/env node
// Serves the repository root the way GitHub Pages does, for local preview and browser tests.
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createServer } from "node:http";
import path from "node:path";

import { ROOT, SITE_URL, toPosix } from "./lib/site.ts";
import release from "./pdf-release.json" with { type: "json" };

const DEFAULT_PORT = 4173;
const BASE_URL = "http://localhost";
const HTTP_OK = 200;
const HTTP_NOT_FOUND = 404;
const INDEX_FILE = "index.html";
const CONTENT_TYPE = "content-type";
const OCTET_TYPE = "application/octet-stream";
const NOT_FOUND_PAGE = path.join(ROOT, "404.html");
// Pages serves the project under this path; the bare root works too, for short local addresses.
const SITE_PATH = new URL(SITE_URL).pathname;
// Release assets that `npm run restore:pdf` puts next to the pages; Pages does not have them.
const NOT_PUBLISHED = new Set(Object.keys(release.files));
const TYPES: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".gif": "image/gif",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".csv": "text/csv; charset=utf-8",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

const PORT = Number(process.env.PORT ?? DEFAULT_PORT);

async function resolveFile(urlPath: string): Promise<string | null> {
  const file = path.join(ROOT, path.normalize(decodeURIComponent(urlPath)));
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return null;
  if (NOT_PUBLISHED.has(toPosix(path.relative(ROOT, file)))) return null;
  const info = await stat(file).catch(() => null);
  if (info?.isDirectory()) return resolveFile(path.posix.join(urlPath, INDEX_FILE));
  return info?.isFile() ? file : null;
}

function withoutSitePath(pathname: string): string {
  return pathname.startsWith(SITE_PATH) ? pathname.slice(SITE_PATH.length - 1) : pathname;
}

async function handleRequest(request: IncomingMessage, response: ServerResponse): Promise<void> {
  const { pathname } = new URL(request.url ?? "/", BASE_URL);
  const found = await resolveFile(withoutSitePath(pathname)).catch(() => null);
  const file = found ?? NOT_FOUND_PAGE;
  const type = TYPES[path.extname(file)] ?? OCTET_TYPE;
  response.writeHead(found === null ? HTTP_NOT_FOUND : HTTP_OK, { [CONTENT_TYPE]: type });
  createReadStream(file).pipe(response);
}

export const server = createServer((request, response) => {
  void handleRequest(request, response);
});

if (import.meta.main) {
  server.listen(PORT, "127.0.0.1", () => {
    console.log(`Serving ${ROOT} at http://127.0.0.1:${String(PORT)}/`);
  });
}
