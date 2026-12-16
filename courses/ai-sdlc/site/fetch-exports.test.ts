// Guards of fetch-exports.ts: release exports, their hashes, the gh stub and the built site files.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

import { copiedFiles } from "./build-config.ts";
import {
  downloadArguments,
  type ExportFile,
  exportsList,
  fetchExports,
  sha256Of,
  tag,
} from "./fetch-exports.ts";

test("the hash of a file is its sha256 in hex", () => {
  assert.equal(
    sha256Of(new TextEncoder().encode("abc")),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
});

test("gh downloads one asset of the release into the given file", () => {
  assert.deepEqual(downloadArguments("asset-1", "a/b.part"), [
    "release",
    "download",
    tag,
    "-R",
    "apolenkov/onec-ai-guide-site",
    "-p",
    "asset-1",
    "-O",
    "a/b.part",
    "--clobber",
  ]);
});

test("the list names the three PDF exports once, with a sha256 hash", () => {
  const names = exportsList.map((file) => file.name);
  assert.equal(new Set(names).size, names.length);
  assert.deepEqual(names, [
    "training/briefing.pdf",
    "docs/decision.pdf",
    "docs/operating-model.pdf",
  ]);
  exportsList.forEach((file) => {
    assert.match(file.sha256, /^[0-9a-f]{64}$/u, file.name);
  });
});

test("every export the site copies is derived from the release list", () => {
  const prefix = "site/.exports/";
  const exported = copiedFiles.filter(([source]) => source.startsWith(prefix));
  assert.deepEqual(
    exported,
    exportsList.map((file) => [`${prefix}${file.name}`, file.name]),
  );
});

const SHA = (text: string): string => sha256Of(new TextEncoder().encode(text));
const GH_STUB = `#!/usr/bin/env node
const fs = require("node:fs");
const args = process.argv.slice(2);
const asset = args[args.indexOf("-p") + 1];
const target = args[args.indexOf("-O") + 1];
fs.appendFileSync(process.env.GH_LOG, asset + " " + target + "\\n");
const contents = JSON.parse(fs.readFileSync(process.env.GH_MAP, "utf8"));
fs.writeFileSync(target, contents[asset] ?? "");
`;

interface Fixture {
  base: string;
  log: string;
  map: string;
  env: NodeJS.ProcessEnv;
  entries: ExportFile[];
}

function fixture(): Fixture {
  const base = fs.mkdtempSync(join(tmpdir(), "onec-exports-"));
  const bin = join(base, "bin");
  const log = join(base, "gh.log");
  const map = join(base, "gh.json");
  fs.mkdirSync(bin, { recursive: true });
  fs.writeFileSync(join(bin, "gh"), GH_STUB);
  fs.chmodSync(join(bin, "gh"), 0o755);
  const entries: ExportFile[] = ["one", "two", "three"].map((text, index) => ({
    name: `docs/file-${text}.pdf`,
    asset: `asset-${String(index + 1)}`,
    sha256: SHA(text),
  }));
  const contents = Object.fromEntries(
    entries.map((entry, index) => [entry.asset, ["one", "two", "three"][index] ?? ""]),
  );
  fs.writeFileSync(map, JSON.stringify(contents));
  const env = {
    ...process.env,
    PATH: `${bin}:${process.env.PATH ?? ""}`,
    GH_LOG: log,
    GH_MAP: map,
  };
  return { base, log, map, env, entries };
}

function calls(log: string): string[] {
  return fs.existsSync(log) ? fs.readFileSync(log, "utf8").split("\n").filter(Boolean) : [];
}

function removeFixture(t: { after: (run: () => void) => void }, base: string): void {
  t.after(() => {
    fs.rmSync(base, { recursive: true, force: true });
  });
}

test("a clean fetch downloads exactly three files", (t) => {
  const f = fixture();
  removeFixture(t, f.base);
  const target = join(f.base, "exports");
  fetchExports(target, f.entries, f.env);
  assert.deepEqual(
    f.entries.map((entry) => fs.readFileSync(join(target, entry.name), "utf8")),
    ["one", "two", "three"],
  );
  assert.equal(calls(f.log).length, 3);
  const first = f.entries[0]?.name ?? "";
  assert.ok(!fs.existsSync(join(target, `${first}.part`)));
});

test("a repeated fetch with the right hashes downloads nothing", (t) => {
  const f = fixture();
  removeFixture(t, f.base);
  const target = join(f.base, "exports");
  fetchExports(target, f.entries, f.env);
  fs.writeFileSync(f.log, "");
  fetchExports(target, f.entries, f.env);
  assert.deepEqual(calls(f.log), []);
});

test("a wrong sha256 is rejected and leaves no final file", (t) => {
  const f = fixture();
  removeFixture(t, f.base);
  const wrong: ExportFile = {
    name: "docs/wrong.pdf",
    asset: "asset-1",
    sha256: SHA("expected"),
  };
  const target = join(f.base, "wrong");
  assert.throws(() => {
    fetchExports(target, [wrong], f.env);
  }, /sha256 mismatch/u);
  assert.equal(calls(f.log).length, 1);
  assert.ok(!fs.existsSync(join(target, wrong.name)));
  assert.ok(!fs.existsSync(join(target, `${wrong.name}.part`)));
});

function makeExports(directory: string): void {
  for (const name of ["docs/decision.pdf", "docs/operating-model.pdf", "training/briefing.pdf"]) {
    fs.mkdirSync(join(directory, dirname(name)), { recursive: true });
    fs.writeFileSync(join(directory, name), "%PDF-1.4\n");
  }
}

function outputFiles(output: string): string[] {
  return fs
    .readdirSync(output, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
}

function downloadTargets(page: string): string[] {
  const html = fs.readFileSync(page, "utf8");
  return [...html.matchAll(/href="([^"]+)"/gu)]
    .map((match) => match[1] ?? "")
    .filter((href) => !/^[a-z][a-z0-9+.-]*:/iu.test(href) && !href.startsWith("#"))
    .map((href) => decodeURI(href.split(/[?#]/u)[0] ?? ""))
    .filter((target) => /\.(?:pdf|docx|pptx|xlsx|vsdx|excalidraw|csv)$/iu.test(target));
}

function checkLinks(page: string): number {
  const targets = downloadTargets(page);
  targets.forEach((target) => {
    assert.ok(fs.existsSync(join(dirname(page), target)), `${page}: ${target}`);
  });
  return targets.length;
}

test("the built site has no docx or pptx and every download link exists", (t) => {
  const base = fs.mkdtempSync(join(tmpdir(), "onec-site-"));
  removeFixture(t, base);
  const exportsDir = join(base, "exports");
  const output = join(base, "site");
  makeExports(exportsDir);
  execFileSync(process.execPath, [join(import.meta.dirname, "build.ts"), output], {
    env: { ...process.env, ONEC_EXPORTS: exportsDir },
    encoding: "utf8",
  });
  const paths = outputFiles(output);
  assert.ok(paths.some((file) => file.endsWith("training/briefing.pdf")));
  const briefing = fs.readFileSync(join(output, "training/briefing.html"), "utf8");
  assert.match(briefing, /href="\.\.\/index\.html#library-files">← К карте курса/u);
  assert.match(
    briefing,
    /<header class="deck-header">[\s\S]*?href="\.\.\/practice\.html">Следующий шаг: практика/u,
  );
  assert.ok(paths.some((file) => file.endsWith("/practice.html")));
  assert.deepEqual(
    paths.filter((file) => /\.(?:docx|pptx)$/iu.test(file)),
    [],
  );
  const downloads = paths
    .filter((file) => file.endsWith(".html"))
    .map((page) => checkLinks(page))
    .reduce((sum, count) => sum + count, 0);
  assert.ok(downloads > 0);
});
