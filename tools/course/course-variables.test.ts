// Tests the variables shared with the course of another site: this copy equals the agreed list, and no course here
// changes them.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

import agreed from "./shared-variables.json" with { type: "json" };

const ROOT = path.resolve(import.meta.dirname, "../..");
const COPY = "tools/course/course-variables.css";
const STYLE_FOLDERS = ["tools/course", "courses/onec-learning/slides"];

/** The variables a stylesheet defines, with one space between the words of a value. */
function definedIn(file: string): [name: string, value: string][] {
  const css = readFileSync(path.join(ROOT, file), "utf8").replace(/\/\*[\s\S]*?\*\//gu, "");
  return [...css.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/gu)].map(([, name = "", value = ""]) => [
    name,
    value.replace(/\s+/gu, " ").trim(),
  ]);
}

test("the shared variables equal the agreed list", () => {
  assert.deepEqual(definedIn(COPY), Object.entries(agreed.variables));
});

test("the agreed list has a version and a date", () => {
  assert.match(agreed.version, /^\d+\.\d+\.\d+$/u);
  assert.match(agreed.date, /^\d{4}-\d{2}-\d{2}$/u);
  assert.ok(!Number.isNaN(Date.parse(agreed.date)));
});

test("no other stylesheet gives a shared variable a value of its own", () => {
  const files = STYLE_FOLDERS.flatMap((folder) =>
    readdirSync(path.join(ROOT, folder))
      .filter((name) => name.endsWith(".css"))
      .map((name) => `${folder}/${name}`),
  ).filter((file) => path.basename(file) !== path.basename(COPY)); // the course publishes the same copy, check:site compares it
  assert.ok(files.length > STYLE_FOLDERS.length);
  const shared = new Set(Object.keys(agreed.variables));
  const redefined = files.flatMap((file) =>
    definedIn(file)
      .filter(([name]) => shared.has(name))
      .map(([name]) => `${file}: ${name}`),
  );
  assert.deepEqual(redefined, []);
});
