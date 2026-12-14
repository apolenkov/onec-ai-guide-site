#!/usr/bin/env node
/**
 * Lists every link URI in a built deck PDF and fails if there are none or any points to a private
 * repository or a local file. With --http also checks that each page answers 200 without login.
 *
 *   node courses/ai-sdlc/slides/check-links.ts [--http] <deck.pdf>
 */
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const args = process.argv.slice(2);
const checkHttp = args[0] === "--http";
if (checkHttp) args.shift();
if (!args[0]) {
  console.error(
    "Usage: node courses/ai-sdlc/slides/check-links.ts [--http] <deck.pdf>",
  );
  process.exit(2);
}
const pdf = resolve(args[0]);

const grep = spawnSync("grep", ["-aoE", "/URI ?\\([^)]*\\)", pdf], {
  encoding: "utf8",
});
if (grep.error) throw grep.error;
if (grep.status !== 0 && grep.status !== 1) {
  throw new Error(grep.stderr || `grep exited with code ${grep.status}`);
}

const uris = [
  ...new Set(
    grep.stdout
      .split(/\r?\n/)
      .filter(Boolean)
      .map((uri) => uri.replace(/^\/URI ?\(/, "").replace(/\)$/, "")),
  ),
].sort();
const privateOrLocal = uris.filter((uri) =>
  /github\.com\/apolenkov\/(private-notes|private-course)|file:/i.test(uri),
);
let failed = 0;

if (checkHttp) {
  for (const uri of uris) {
    let status = "";
    for (let attempt = 0; attempt < 2; attempt++) {
      const result = spawnSync(
        "curl",
        [
          "-s",
          "-o",
          "/dev/null",
          "-L",
          "--max-time",
          "30",
          "-A",
          "Mozilla/5.0",
          "-w",
          "%{http_code}",
          uri.split("#", 1)[0],
        ],
        { encoding: "utf8" },
      );
      status =
        result.status === 0
          ? result.stdout.trim()
          : `error ${result.status ?? result.error?.message}`;
      if (status === "200") break;
    }
    console.log(`${status} ${uri}`);
    if (status !== "200") failed++;
  }
} else {
  console.log(uris.join("\n"));
}

const opened = checkHttp
  ? `unavailable: ${failed}`
  : "availability not checked, pass --http";
console.log(
  `URI: ${uris.length}, private repositories and local files: ${privateOrLocal.length}, ${opened}`,
);
if (uris.length === 0 || privateOrLocal.length > 0 || failed > 0)
  process.exitCode = 1;
