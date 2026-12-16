#!/usr/bin/env node
// Serves the repository root the way GitHub Pages does, for local preview and browser tests.
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createServer } from "node:http";
import path from "node:path";

import { ROOT } from "./lib/site.ts";

const DEFAULT_PORT = 4173;
const BASE_URL = "http://localhost";
const HTTP_OK = 200;
const HTTP_NOT_FOUND = 404;
const INDEX_FILE = "index.html";
const CONTENT_TYPE = "content-type";
const TEXT_TYPE = "text/plain; charset=utf-8";
const OCTET_TYPE = "application/octet-stream";
const NOT_FOUND_BODY = "Not found\n";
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
  const info = await stat(file).catch(() => null);
  if (info?.isDirectory()) return resolveFile(path.posix.join(urlPath, INDEX_FILE));
  return info?.isFile() ? file : null;
}

async function handleRequest(request: IncomingMessage, response: ServerResponse): Promise<void> {
  const { pathname } = new URL(request.url ?? "/", BASE_URL);
  const file = await resolveFile(pathname).catch(() => null);
  if (file === null) {
    response.writeHead(HTTP_NOT_FOUND, { [CONTENT_TYPE]: TEXT_TYPE }).end(NOT_FOUND_BODY);
    return;
  }
  const type = TYPES[path.extname(file)] ?? OCTET_TYPE;
  response.writeHead(HTTP_OK, { [CONTENT_TYPE]: type });
  createReadStream(file).pipe(response);
}

const server = createServer((request, response) => {
  void handleRequest(request, response);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Serving ${ROOT} at http://127.0.0.1:${String(PORT)}/`);
});
