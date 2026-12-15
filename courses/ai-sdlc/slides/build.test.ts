// Tests of the deck export cleanup: the Chrome profile and old slide pictures do not stay behind.
import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { mock, type TestContext } from "node:test";

import { printPdf, renderSlides } from "./build.ts";

function executable(path: string, body: string): string {
  writeFileSync(path, `#!/bin/sh\n${body}\n`);
  chmodSync(path, 0o755);
  return path;
}

function tempRoot(t: TestContext, prefix: string): string {
  const root = mkdtempSync(join(tmpdir(), prefix));
  t.after(() => {
    rmSync(root, { recursive: true, force: true });
  });
  return root;
}

test("printPdf removes its temporary Chrome profile on success and failure", (t) => {
  const root = tempRoot(t, "deck-print-");
  const profiles = join(root, "profiles");
  const deck = join(root, "deck");
  mkdirSync(profiles);
  mkdirSync(deck);
  const chrome = executable(join(root, "chrome"), "exit 0");
  printPdf({ deckDir: deck, page: join(deck, "index.html"), chrome, tempRoot: profiles });
  assert.deepEqual(readdirSync(profiles), []);
  const broken = executable(join(root, "chrome-fail"), "exit 1");
  assert.throws(() => {
    printPdf({
      deckDir: deck,
      page: join(deck, "index.html"),
      chrome: broken,
      tempRoot: profiles,
    });
  });
  assert.deepEqual(readdirSync(profiles), []);
});

test("renderSlides removes old slide pictures before cutting the new ones", (t) => {
  const root = tempRoot(t, "deck-render-");
  const bin = join(root, "bin");
  const deck = join(root, "deck");
  mkdirSync(bin);
  mkdirSync(deck);
  writeFileSync(join(deck, "slide-09.png"), "stale");
  executable(join(bin, "pdftoppm"), 'for last in "$@"; do :; done\n: > "${last}-1.png"');
  t.after(() => {
    mock.restoreAll();
  });
  mock.property(process, "env", {
    ...process.env,
    PATH: `${bin}:${process.env.PATH ?? ""}`,
  });
  renderSlides(deck);
  assert.deepEqual(readdirSync(deck), ["slide-01.png"]);
});
