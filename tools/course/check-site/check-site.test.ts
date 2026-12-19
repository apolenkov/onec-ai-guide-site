// Tests of check-site.ts in headless Chrome: a valid fake site passes, broken links and images fail.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test, { type TestContext } from "node:test";

import { checkSite } from "./check-site.ts";

const CLI = join(import.meta.dirname, "check-site.ts");
const PAGE_HEAD = '<!doctype html><html lang="en"><head><meta charset="utf-8">';
const PAGE_TAIL = "</body></html>";

function fakeSite(t: TestContext, files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "check-site-fixture-"));
  t.after(() => {
    rmSync(root, { recursive: true, force: true });
  });
  for (const [name, content] of Object.entries(files)) {
    const file = join(root, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  return root;
}

function runCli(root: string): { status: number | null; output: string } {
  const result = spawnSync(process.execPath, [CLI, root], { encoding: "utf8" });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

test("a valid local site passes the browser check", async (t) => {
  const root = fakeSite(t, {
    "index.html": `${PAGE_HEAD}<title>Home</title><link rel="stylesheet" href="style.css"><script src="script.js"></script></head><body><a href="page.html#section">next</a></body></html>`,
    "page.html": `${PAGE_HEAD}<title>Page</title></head><body><h1 id="section">Section</h1><a href="index.html">home</a>${PAGE_TAIL}`,
    "style.css": "body { margin: 0; }",
    "script.js": "document.documentElement.dataset.checked = 'yes';",
  });
  const report = await checkSite(root);
  assert.equal(report.errorCount, 0, JSON.stringify(report.pages));
  assert.equal(report.pages.length, 2);
});

test("a fake site with a broken internal link fails", (t) => {
  const root = fakeSite(t, {
    "index.html": `${PAGE_HEAD}<title>Broken link</title></head><body><a href="missing.html">missing</a>${PAGE_TAIL}`,
  });
  const result = runCli(root);
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /broken link: .*missing\.html/u);
});

test("a fake site with a missing image fails", (t) => {
  const root = fakeSite(t, {
    "index.html": `${PAGE_HEAD}<title>Missing image</title></head><body><img src="missing.png" alt="missing">${PAGE_TAIL}`,
  });
  const result = runCli(root);
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /image missing: .*missing\.png/u);
});

test("a fake site with a missing stylesheet and script fails", async (t) => {
  const root = fakeSite(t, {
    "index.html": `${PAGE_HEAD}<title>Missing assets</title><link rel="stylesheet" href="style.css"><script src="script.js"></script></head><body>${PAGE_TAIL}`,
  });
  const report = await checkSite(root);
  const text = report.pages.flatMap((page) => page.errors).join("\n");
  assert.ok(report.errorCount >= 2);
  assert.match(text, /style missing: .*style\.css/u);
  assert.match(text, /script missing: .*script\.js/u);
});
