// Tests of the deck export cleanup: the Chrome profile and old slide pictures do not stay behind.
import assert from "node:assert/strict";
import * as nodeFs from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { mock, type TestContext } from "node:test";

import { isRecord } from "../../../tools/diagrams/shape.ts";
import { printPdf, renderSlides } from "./build.ts";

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
  const chrome = executable(join(root, "chrome"), "exit 0");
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

test("renderSlides removes old slide pictures before cutting the new ones", (t) => {
  const root = tempRoot(t, "deck-render-");
  const bin = join(root, "bin");
  const deck = join(root, "deck");
  nodeFs.mkdirSync(bin);
  nodeFs.mkdirSync(deck);
  nodeFs.writeFileSync(join(deck, "slide-09.png"), "stale");
  executable(join(bin, "pdftoppm"), 'for last in "$@"; do :; done\n: > "${last}-1.png"');
  t.after(() => {
    mock.restoreAll();
  });
  mock.property(process, "env", {
    ...process.env,
    PATH: `${bin}:${process.env.PATH ?? ""}`,
  });
  renderSlides(deck);
  assert.deepEqual(nodeFs.readdirSync(deck), ["slide-01.png"]);
});

test("the gate runs the onec build checks and the pack check", () => {
  const root = join(import.meta.dirname, "..", "..", "..");
  const packageJson: unknown = JSON.parse(nodeFs.readFileSync(join(root, "package.json"), "utf8"));
  assert.ok(isRecord(packageJson));
  const scripts = packageJson.scripts;
  assert.ok(isRecord(scripts));
  const testScript = scripts.test;
  const checkScript = scripts.check;
  assert.ok(typeof testScript === "string");
  assert.ok(typeof checkScript === "string");
  assert.match(testScript, /npm run test:onec-builds/u);
  const ci = nodeFs.readFileSync(join(root, ".github", "workflows", "ci.yml"), "utf8");
  assert.match(ci, /run: npm test/u);
  assert.match(ci, /run: npm run check/u);
});
