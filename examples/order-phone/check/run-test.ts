// OneScript test: both functions of the common module against cases.json.
import { spawnSync } from "node:child_process";
import { accessSync, constants, existsSync, statSync } from "node:fs";
import path from "node:path";
import process from "node:process";

import {
  COMMON_MODULE,
  EXAMPLE_DIR,
  fail,
  firstLine,
  INSTALL_HINT,
  requireFile,
  type Tools,
} from "./core.ts";

/** Files the command could be named as on Windows: PATHEXT names first, the bare name last. */
function commandFiles(name: string): string[] {
  if (process.platform !== "win32") return [name];
  const extensions = (process.env.PATHEXT ?? ".EXE;.CMD;.BAT")
    .split(";")
    .filter((extension) => extension !== "");
  return [...extensions.map((extension) => `${name}${extension}`), name];
}

/** A PATH hit must be a runnable file: a folder or a non-executable file named oscript is not. */
function isExecutable(file: string): boolean {
  try {
    if (!statSync(file).isFile()) return false;
    if (process.platform !== "win32") accessSync(file, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

function fromPath(name: string): string {
  const folders = (process.env.PATH ?? "").split(path.delimiter).filter((dir) => dir !== "");
  const found = folders
    .flatMap((dir) => commandFiles(name).map((file) => path.join(dir, file)))
    .find((file) => isExecutable(file));
  if (found === undefined) {
    fail(`Команда ${name} не найдена в PATH: ${INSTALL_HINT} или укажи OSCRIPT=<путь>.`);
  }
  return found;
}

/** OSCRIPT may hold a path — or just the command name, then PATH decides. */
export function resolveOscript(configured: string): string {
  const looksLikePath =
    path.isAbsolute(configured) || configured.includes("/") || configured.includes("\\");
  return looksLikePath ? requireFile(configured, INSTALL_HINT) : fromPath(configured);
}

export function checkOscriptTest(sourceDir: string, tools: Tools): boolean {
  const oscript = resolveOscript(tools.oscript);
  const modulePath = path.join(sourceDir, COMMON_MODULE);
  if (!existsSync(modulePath)) {
    console.error(`Общий модуль не найден: ${modulePath}`);
    return false;
  }
  const script = path.join(EXAMPLE_DIR, "test.os");
  // Since CVE-2024-27980 (Node.js 22+) spawnSync refuses .cmd and .bat without a shell (EINVAL),
  // so a Windows wrapper runs through cmd.exe itself. /s drops the outer quotes, and
  // windowsVerbatimArguments keeps Node from escaping the inner ones.
  const isWrapper = process.platform === "win32" && /\.(?:cmd|bat)$/iu.test(oscript);
  const result = isWrapper
    ? spawnSync("cmd.exe", ["/d", "/s", "/c", `""${oscript}" "${script}" "${modulePath}""`], {
        stdio: "inherit",
        windowsVerbatimArguments: true,
      })
    : spawnSync(oscript, [script, modulePath], { stdio: "inherit" });
  if (result.error !== undefined) {
    console.error(`Тест: не удалось запустить ${oscript}: ${firstLine(result.error.message)}`);
    return false;
  }
  if ((result.status ?? 1) !== 0) {
    console.error("Тест: oscript завершился с кодом 1, смотри вывод выше.");
    return false;
  }
  console.log("Тест: все случаи cases.json совпали с решением функций.");
  return true;
}
