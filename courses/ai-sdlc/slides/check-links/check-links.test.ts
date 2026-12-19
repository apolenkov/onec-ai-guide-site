// Tests of check-links.ts: PDF links, arguments, the report line, and that pages are requested only with --online.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { text } from "node:stream/consumers";
import test, { mock } from "node:test";

import {
  isPrivateOrLocal,
  pageAddress,
  parseArgs,
  passed,
  pdfUris,
  summary,
} from "./check-links.ts";

const pdf = (text: string): Uint8Array => Buffer.from(text, "utf8");

test("ссылки PDF: каждая /URI один раз, по порядку, кириллица из UTF-8", () => {
  const body = [
    "<< /A << /S /URI /URI (https://b.example/page#x) >> >>",
    "<< /URI(https://a.example/) >> << /URI (https://b.example/page#x) >>",
    "/URI (https://c.example/путь)",
    "/URI (broken",
    ") not a link",
  ].join("\n");
  assert.deepEqual(pdfUris(pdf(body)), [
    "https://a.example/",
    "https://b.example/page#x",
    "https://c.example/путь",
  ]);
  assert.deepEqual(pdfUris(pdf("no links")), []);
});

test("закрытые репозитории и локальные файлы отмечены", () => {
  assert.ok(isPrivateOrLocal("https://github.com/apolenkov/private-notes/issues/1"));
  assert.ok(isPrivateOrLocal("https://github.com/Apolenkov/private-course"));
  assert.ok(isPrivateOrLocal("file:///Users/x/deck.html"));
  assert.ok(!isPrivateOrLocal("https://github.com/apolenkov/onec-ai-guide-site/releases"));
  assert.ok(!isPrivateOrLocal("https://apolenkov.github.io/onec-ai-guide-site/"));
});

test("аргументы, адрес страницы и итог", () => {
  assert.deepEqual(parseArgs(["--online", "deck.pdf"]), {
    online: true,
    pdf: "deck.pdf",
  });
  assert.deepEqual(parseArgs(["deck.pdf"]), {
    online: false,
    pdf: "deck.pdf",
  });
  assert.deepEqual(parseArgs(["deck.pdf", "--online"]), { online: true, pdf: "deck.pdf" });
  assert.equal(parseArgs([]), undefined);
  assert.equal(parseArgs(["--online"]), undefined);
  assert.equal(parseArgs(["--http", "deck.pdf"]), undefined);
  assert.equal(parseArgs(["deck.pdf", "--http"]), undefined);
  assert.equal(parseArgs(["--online", "--online", "deck.pdf"]), undefined);
  assert.equal(parseArgs(["--online", "deck.pdf", "other.pdf"]), undefined);
  assert.equal(pageAddress("https://a.example/p#part"), "https://a.example/p");
  assert.equal(
    summary(["a", "b"], 0, undefined),
    "URI: 2, private repositories and local files: 0, availability not checked, pass --online",
  );
  assert.equal(
    summary(["a"], 1, 2),
    "URI: 1, private repositories and local files: 1, unavailable: 2",
  );
  assert.ok(passed(["a"], 0, undefined));
  assert.ok(!passed([], 0, undefined));
  assert.ok(!passed(["a"], 1, 0));
  assert.ok(!passed(["a"], 0, 1));
});

/** What a run of check-links.ts printed and how it ended, and the paths its stand-in server was asked for. */
interface Run {
  status: number | null;
  stdout: string;
  requested: (string | undefined)[];
}

/** A stand-in for the pages on 127.0.0.1: 200 for /ok..., 404 for the rest; it remembers every request. */
async function startStandIn() {
  const handler = mock.fn((request: IncomingMessage, response: ServerResponse) => {
    response.writeHead(request.url?.startsWith("/ok") ? 200 : 404).end();
  });
  const server = createServer(handler);
  await new Promise<void>((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  return {
    server,
    base: `http://127.0.0.1:${String(address.port)}`,
    requested: () => handler.mock.calls.map((call) => call.arguments[0].url),
  };
}

/** Runs check-links.ts on a PDF whose links are the `paths` of the stand-in server. */
async function runCheck(flags: string[], paths: string[]): Promise<Run> {
  const { server, base, requested } = await startStandIn();
  const folder = mkdtempSync(join(tmpdir(), "check-links-test-"));
  try {
    const links = paths.map((path) => `<< /S /URI /URI (${base}${path}) >>`);
    const pdf = join(folder, "deck.pdf");
    writeFileSync(pdf, ["%PDF-1.4", ...links, "%%EOF"].join("\n"), "latin1");
    const script = join(import.meta.dirname, "check-links.ts");
    const child = spawn(process.execPath, [script, ...flags, pdf], {
      env: { PATH: process.env.PATH ?? "" },
      stdio: ["ignore", "pipe", "inherit"],
    });
    const [stdout, status] = await Promise.all([
      text(child.stdout),
      once(child, "close").then(([code]: unknown[]) => (typeof code === "number" ? code : null)),
    ]);
    return { status, stdout: stdout.replaceAll(base, "BASE"), requested: requested() };
  } finally {
    server.close();
    rmSync(folder, { recursive: true, force: true });
  }
}

test("без --online ссылки только перечисляются: ни один адрес не запрашивается", async () => {
  const run = await runCheck([], ["/ok", "/ok#part", "/missing"]);
  assert.deepEqual(run.requested, []);
  assert.equal(run.status, 0);
  assert.match(run.stdout, /availability not checked, pass --online/);
});

test("с --online запрашиваются страницы, и только заглушка на 127.0.0.1", async () => {
  const good = await runCheck(["--online"], ["/ok", "/ok#part"]);
  assert.deepEqual(good.requested, ["/ok", "/ok"]);
  assert.equal(good.status, 0);
  assert.match(good.stdout, /unavailable: 0/);
  const bad = await runCheck(["--online"], ["/ok", "/missing"]);
  assert.deepEqual(bad.requested, ["/missing", "/missing", "/ok"]);
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /404 BASE\/missing/);
  assert.match(bad.stdout, /unavailable: 1/);
});

test("чужой флаг — подсказка и код 2, ни один адрес не запрашивается", async () => {
  const run = await runCheck(["--http"], ["/ok"]);
  assert.equal(run.status, 2);
  assert.equal(run.stdout, "");
  assert.deepEqual(run.requested, []);
});
