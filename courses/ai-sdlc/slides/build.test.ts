// Tests of the deck export cleanup: the Chrome profile and old slide pictures do not stay behind.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import * as nodeFs from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";

import { isRecord } from "../../../tools/lib/shape.ts";
import { twoPages } from "../../../tools/lib/two-page-pdf.ts";
import { printPdf } from "./build.ts";

function executable(path: string, body: string): string {
  nodeFs.writeFileSync(path, `#!/bin/sh\n${body}\n`);
  nodeFs.chmodSync(path, 0o755);
  return path;
}

function tempRoot(t: TestContext, prefix: string): string {
  const root = nodeFs.mkdtempSync(join(tmpdir(), prefix));
  t.after(() => {
    nodeFs.rmSync(root, { recursive: true, force: true });
  });
  return root;
}

test("printPdf removes its temporary Chrome profile on success and failure", (t) => {
  const root = tempRoot(t, "deck-print-");
  const profiles = join(root, "profiles");
  const deck = join(root, "deck");
  nodeFs.mkdirSync(profiles);
  nodeFs.mkdirSync(deck);
  const valid = join(root, "valid.pdf");
  nodeFs.writeFileSync(valid, twoPages("BT /F 24 Tf 72 720 Td (New) Tj ET"));
  const chrome = executable(
    join(root, "chrome"),
    'for a in "$@"; do case "$a" in --print-to-pdf=*) cat ' +
      JSON.stringify(valid) +
      ` > "\${a#--print-to-pdf=}";; esac; done`,
  );
  printPdf({ deckDir: deck, page: join(deck, "index.html"), chrome, tempRoot: profiles });
  assert.deepEqual(nodeFs.readdirSync(profiles), []);
  const broken = executable(join(root, "chrome-fail"), "exit 1");
  assert.throws(() => {
    printPdf({
      deckDir: deck,
      page: join(deck, "index.html"),
      chrome: broken,
      tempRoot: profiles,
    });
  });
  assert.deepEqual(nodeFs.readdirSync(profiles), []);
});

test("printPdf rejects a 19-byte truncated PDF at code 0 and keeps the old deck.pdf", (t) => {
  const root = tempRoot(t, "deck-short-");
  const profiles = join(root, "profiles");
  const deck = join(root, "deck");
  nodeFs.mkdirSync(profiles);
  nodeFs.mkdirSync(deck);
  const old = twoPages("BT /F 24 Tf 72 720 Td (Old) Tj ET");
  nodeFs.writeFileSync(join(deck, "deck.pdf"), old);
  const short = join(root, "short.pdf");
  nodeFs.writeFileSync(short, "%PDF-1.7\nTRUNCATED\n");
  const chrome = executable(
    join(root, "chrome-short"),
    'for a in "$@"; do case "$a" in --print-to-pdf=*) cat ' +
      JSON.stringify(short) +
      ` > "\${a#--print-to-pdf=}";; esac; done`,
  );
  assert.throws(() => {
    printPdf({ deckDir: deck, page: join(deck, "index.html"), chrome, tempRoot: profiles });
  }, /Chrome did not write deck\.pdf/u);
  assert.equal(nodeFs.readFileSync(join(deck, "deck.pdf"), "utf8"), old);
  assert.deepEqual(nodeFs.readdirSync(profiles), []);
});

test("renderSlides removes old slide pictures before cutting the new ones", (t) => {
  const root = tempRoot(t, "deck-render-");
  const bin = join(root, "bin");
  const deck = join(root, "deck");
  nodeFs.mkdirSync(bin);
  nodeFs.mkdirSync(deck);
  nodeFs.writeFileSync(join(deck, "slide-09.png"), "stale");
  executable(join(bin, "pdftoppm"), `for last in "$@"; do :; done\n: > "\${last}-1.png"`);
  // A child process: on Linux a mocked process.env does not change where programs are looked up.
  const module = JSON.stringify(new URL("build.ts", import.meta.url).href);
  execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `const { renderSlides } = await import(${module}); renderSlides(${JSON.stringify(deck)});`,
    ],
    { env: { ...process.env, PATH: `${bin}:${process.env.PATH ?? ""}` }, stdio: "pipe" },
  );
  assert.deepEqual(nodeFs.readdirSync(deck), ["slide-01.png"]);
});

test("the gate runs the build checks and the site comparison", () => {
  const root = join(import.meta.dirname, "..", "..", "..");
  const packageJson: unknown = JSON.parse(nodeFs.readFileSync(join(root, "package.json"), "utf8"));
  assert.ok(isRecord(packageJson));
  const scripts = packageJson.scripts;
  assert.ok(isRecord(scripts));
  // npm test calls the site checks through test:site; both links must hold.
  const { test: gate, "test:site": siteScript } = scripts;
  assert.ok(typeof gate === "string" && typeof siteScript === "string");
  assert.match(gate, /npm run test:site(?: |$)/u);
  assert.match(siteScript, /npm run test:builds(?: |$)/u);
  assert.match(siteScript, /npm run check:site(?: |$)/u);
  const ci = nodeFs.readFileSync(join(root, ".github", "workflows", "ci.yml"), "utf8");
  assert.match(ci, /run: npm test/u);
  assert.match(ci, /^on:\n {2}workflow_dispatch:\n\n/mu);
});
