#!/usr/bin/env node
// Serves the repository root the way GitHub Pages does, for local preview and browser tests.
import { createReadStream } from "node:fs";
import { realpath, stat } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createServer } from "node:http";
import path from "node:path";

import { publishedFiles } from "../courses/ai-sdlc/site/build-config.ts";
import { ROOT, SITE_URL } from "./lib/site.ts";

const DEFAULT_PORT = 4173;
const BASE_URL = "http://localhost";
const HTTP_OK = 200;
const HTTP_NOT_FOUND = 404;
const INDEX_FILE = "index.html";
const CONTENT_TYPE = "content-type";
const OCTET_TYPE = "application/octet-stream";
const NOT_FOUND_PAGE = "/404.html";
// Pages serves the project under this path; the bare root works too, for short local addresses.
const SITE_PATH = new URL(SITE_URL).pathname;
const TYPES: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
};

const PORT = Number(process.env.PORT ?? DEFAULT_PORT);

function publishedPath(urlPath: string): string | undefined {
  const file = decodeURIComponent(urlPath).slice(1);
  if (file.split("/").some((part) => part.startsWith(".") || part.includes("\\"))) return undefined;
  if (publishedFiles.has(file)) return file;
  const index = path.posix.join(file, INDEX_FILE);
  return publishedFiles.has(index) ? index : undefined;
}

async function resolveFile(root: string, urlPath: string): Promise<string | null> {
  const published = publishedPath(urlPath);
  if (published === undefined) return null;
  const directory = await realpath(root);
  const expected = path.join(directory, published);
  const actual = await realpath(expected);
  // The publication list never includes a link to another file, even inside the repository.
  if (actual !== expected) return null;
  return (await stat(actual)).isFile() ? actual : null;
}

function withoutSitePath(pathname: string): string {
  return pathname.startsWith(SITE_PATH) ? pathname.slice(SITE_PATH.length - 1) : pathname;
}

async function handleRequest(
  root: string,
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  const { pathname } = new URL(request.url ?? "/", BASE_URL);
  const found = await resolveFile(root, withoutSitePath(pathname)).catch(() => null);
  const file = found ?? (await resolveFile(root, NOT_FOUND_PAGE).catch(() => null));
  if (file === null) {
    response.writeHead(HTTP_NOT_FOUND);
    response.end();
    return;
  }
  const type = TYPES[path.extname(file)] ?? OCTET_TYPE;
  response.writeHead(found === null ? HTTP_NOT_FOUND : HTTP_OK, { [CONTENT_TYPE]: type });
  createReadStream(file).pipe(response);
}

export function createSiteServer(root: string): ReturnType<typeof createServer> {
  return createServer((request, response) => {
    void handleRequest(root, request, response);
  });
}

export const server = createSiteServer(ROOT);

if (import.meta.main) {
  server.listen(PORT, "127.0.0.1", () => {
    console.log(`Serving ${ROOT} at http://127.0.0.1:${String(PORT)}/`);
  });
}
