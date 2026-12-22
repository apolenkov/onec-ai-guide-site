/**
 * Browser code is written in TypeScript as `<name>.browser.ts`; pages load `<name>.js`.
 * `npm run build:browser` writes each `.js` in the browser cache; the `.js` files are not kept in git.
 * Builds that inline browser code call `toBrowserJs` themselves.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import ts from "typescript";

export const BROWSER_SOURCE = /\.browser\.ts$/;

/** Strips the types of one browser source; the result runs in the browser as a classic script. */
export function toBrowserJs(source: string): string {
  return ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2024,
      module: ts.ModuleKind.Preserve,
      alwaysStrict: false,
      removeComments: false,
    },
  }).outputText;
}

/** Reads one browser source and strips its types. */
export function readBrowserJs(path: string): string {
  return toBrowserJs(readFileSync(path, "utf8"));
}

/** Output path of a browser source: `deck.browser.ts` → `deck.js`. */
export function browserOutput(path: string): string {
  return path.replace(BROWSER_SOURCE, ".js");
}

function main(): void {
  const root = join(import.meta.dirname, "../..");
  const sources = execFileSync("git", ["ls-files", "-z"], {
    cwd: root,
    encoding: "utf8",
  })
    .split("\0")
    .filter((path) => path.endsWith(".browser.ts"));
  sources.forEach((path) => {
    const target = join(root, ".cache/browser", browserOutput(path));
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, readBrowserJs(join(root, path)));
  });
  console.log(`собрано файлов для браузера: ${String(sources.length)}`);
}

if (import.meta.main) main();
