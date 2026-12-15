// Tests of build.ts: the deck output has the page, stylesheet and compiled browser scripts.
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { buildLearningDeck, parseOutput } from "./build.ts";

test("the deck build writes the page, stylesheet and both scripts", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "onec-learning-build-"));
  t.after(() => {
    rmSync(dir, { recursive: true, force: true });
  });
  buildLearningDeck(dir);
  for (const name of ["index.html", "deck.css", "deck.js", "notes.js"]) {
    assert.equal(existsSync(join(dir, name)), true, name);
  }
  const deck = readFileSync(join(dir, "deck.js"), "utf8");
  const notes = readFileSync(join(dir, "notes.js"), "utf8");
  assert.match(deck, /querySelectorAll/);
  assert.doesNotMatch(deck, /declare const sources/u);
  assert.match(notes, /slideNotes/);
});

test("the output directory comes from --result or the first positional argument", () => {
  assert.equal(parseOutput(["--result", "/tmp/a"]), "/tmp/a");
  assert.equal(parseOutput(["/tmp/b"]), "/tmp/b");
  assert.equal(parseOutput(["--result", "/tmp/a", "/tmp/b"]), "/tmp/a");
  assert.throws(() => parseOutput([]), /Usage/u);
  assert.throws(() => parseOutput(["--result", "  "]), /Usage/u);
});
