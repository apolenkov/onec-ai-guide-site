/** Страницы загружают <name>.js из исходника <name>.browser.ts. Команда npm run build:browser пишет файлы в кеш. Для вставки скрипта в страницу сборка вызывает toBrowserJs напрямую. */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import ts from "typescript";

export const BROWSER_SOURCE = /\.browser\.ts$/;

/** После удаления типов код выполняется в браузере. */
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

export function readBrowserJs(path: string): string {
  return toBrowserJs(readFileSync(path, "utf8"));
}

/** Например, deck.browser.ts превращается в deck.js. */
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
