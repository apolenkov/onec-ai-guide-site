#!/usr/bin/env node
/** Check links embedded in a generated deck PDF. */
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const checkHttp = args[0] === "--http";
if (checkHttp) args.shift();
const pdf = resolve(args[0] ?? resolve(scriptDirectory, "../../slides/ai-in-1c-development/deck.pdf"));

const grep = spawnSync("grep", ["-aoE", "/URI ?\\([^)]*\\)", pdf], { encoding: "utf8" });
if (grep.error) throw grep.error;
if (grep.status !== 0 && grep.status !== 1) {
  throw new Error(grep.stderr || `grep exited with code ${grep.status}`);
}

const uris = [...new Set(grep.stdout.split(/\r?\n/).filter(Boolean).map((uri) => uri.replace(/^\/URI ?\(/, "").replace(/\)$/, "")))].sort();
const privateOrLocal = uris.filter((uri) => /github\.com\/apolenkov\/(private-notes|private-course)|file:/i.test(uri));
let failed = 0;

if (checkHttp) {
  for (const uri of uris) {
    let status = "";
    for (let attempt = 0; attempt < 2; attempt++) {
      const result = spawnSync(
        "curl",
        ["-s", "-o", "/dev/null", "-L", "--max-time", "30", "-A", "Mozilla/5.0", "-w", "%{http_code}", uri.split("#", 1)[0]],
        { encoding: "utf8" },
      );
      status = result.status === 0 ? result.stdout.trim() : `error ${result.status ?? result.error?.message}`;
      if (status === "200") break;
    }
    console.log(`${status} ${uri}`);
    if (status !== "200") failed++;
  }
} else {
  console.log(uris.join("\n"));
}

const opened = checkHttp ? `unavailable: ${failed}` : "availability not checked, pass --http";
console.log(`URI: ${uris.length}, private repositories and local files: ${privateOrLocal.length}, ${opened}`);
if (uris.length === 0 || privateOrLocal.length > 0 || failed > 0) process.exitCode = 1;
