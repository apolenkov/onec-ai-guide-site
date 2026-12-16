// Tests of build.ts: the offline route, legacy slides and compiled deck scripts.
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { buildLearningDeck, parseOutput } from "./build.ts";

test("the course build writes the pages, resources and both deck scripts", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "onec-learning-build-"));
  t.after(() => {
    rmSync(dir, { recursive: true, force: true });
  });
  buildLearningDeck(dir);
  for (const name of [
    "index.html",
    "setup.html",
    "lab.html",
    "audit.html",
    "audit.md",
    "course.css",
    "primer.html",
    "deck.css",
    "deck.js",
    "notes.js",
  ]) {
    assert.equal(existsSync(join(dir, name)), true, name);
  }
  checkCoursePages(dir);
  const deck = readFileSync(join(dir, "deck.js"), "utf8");
  const notes = readFileSync(join(dir, "notes.js"), "utf8");
  assert.match(deck, /querySelectorAll/);
  assert.doesNotMatch(deck, /declare const sources/u);
  assert.match(notes, /slideNotes/);
});

function checkCoursePages(dir: string): void {
  const read = (name: string) => readFileSync(join(dir, name), "utf8");
  const pages = ["index.html", "setup.html", "lab.html", "audit.html", "primer.html"];
  for (const name of pages) {
    const html = read(name);
    const hrefs = [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gu)].map((match) => match[1]);
    assert.equal(new Set(hrefs).size, hrefs.length, name);
    if (name !== "index.html") assert.ok(hrefs.includes("index.html"), name);
  }
  const map = read("index.html");
  const primer = read("primer.html");
  for (let slide = 1; slide <= 12; slide += 1) {
    const id = `s${String(slide)}`;
    assert.ok(map.includes(`id="${id}"`) && map.includes(`href="primer.html#${id}"`));
    assert.ok(primer.includes(`id="${id}"`));
  }
  assert.equal((map.match(/class="primary"/gu) ?? []).length, 1, "index.html");
  checkNavigation(read);
  checkAuditBoundaries(read("audit.html"));
}

function checkNavigation(read: (name: string) => string): void {
  const nextSteps: readonly (readonly [string, RegExp])[] = [
    ["setup.html", /class="primary" href="lab\.html"/u],
    ["lab.html", /class="primary" href="audit\.html"/u],
    ["audit.html", /class="primary" href="primer\.html"/u],
    ["primer.html", /href="setup\.html"/u],
  ];
  for (const [name, pattern] of nextSteps) assert.match(read(name), pattern, name);
}

function checkAuditBoundaries(audit: string): void {
  assert.ok(audit.indexOf('class="scope-box"') < audit.indexOf('id="scope"'));
  for (const phrase of ["Только чтение", "копии учебной базы", "рабочие данные", "рабочей базе"])
    assert.ok(audit.includes(phrase), phrase);
  assert.match(audit, /href="audit\.md" download/u);
}

test("the output directory comes from --result or the first positional argument", () => {
  assert.equal(parseOutput(["--result", "/tmp/a"]), "/tmp/a");
  assert.equal(parseOutput(["/tmp/b"]), "/tmp/b");
  assert.equal(parseOutput(["--result", "/tmp/a", "/tmp/b"]), "/tmp/a");
  assert.throws(() => parseOutput([]), /Usage/u);
  assert.throws(() => parseOutput(["--result", "  "]), /Usage/u);
});
