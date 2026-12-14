// Guards of fetch-exports.ts: the hash of a file, the arguments of gh and the list of exports the site copies.

import assert from "node:assert/strict";
import { test } from "node:test";

import { copiedFiles } from "./build-config.ts";
import { downloadArguments, exportsList, sha256Of, tag } from "./fetch-exports.ts";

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

test("the list names every export once, with a sha256 hash", () => {
  const names = exportsList.map((file) => file.name);
  assert.equal(new Set(names).size, names.length);
  exportsList.forEach((file) => {
    assert.match(file.sha256, /^[0-9a-f]{64}$/u, file.name);
  });
});

test("every export the site copies comes from the release", () => {
  const prefix = "site/.exports/";
  const listed = new Set(exportsList.map((file) => file.name));
  copiedFiles
    .map(([source]) => source)
    .filter((source) => source.startsWith(prefix))
    .forEach((source) => {
      assert.ok(listed.has(source.slice(prefix.length)), source);
    });
});
