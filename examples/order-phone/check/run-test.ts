// OneScript test: both functions of the common module against cases.json.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import process from "node:process";

import { COMMON_MODULE, EXAMPLE_DIR, fail, INSTALL_HINT, requireFile, type Tools } from "./core.ts";

/** Files the command could be named as on Windows, where PATH hits may carry an extension. */
function commandFiles(name: string): string[] {
  if (process.platform !== "win32") return [name];
  const extensions = (process.env.PATHEXT ?? ".EXE;.CMD;.BAT").split(";");
  return [name, ...extensions.map((extension) => `${name}${extension}`)];
}

function fromPath(name: string): string {
  const folders = (process.env.PATH ?? "").split(path.delimiter).filter((dir) => dir !== "");
  const found = folders
    .flatMap((dir) => commandFiles(name).map((file) => path.join(dir, file)))
    .find((file) => existsSync(file));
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
  const result = spawnSync(oscript, [path.join(EXAMPLE_DIR, "test.os"), modulePath], {
    stdio: "inherit",
  });
  if ((result.status ?? 1) !== 0) {
    console.error("Тест: oscript завершился с кодом 1, смотри вывод выше.");
    return false;
  }
  console.log("Тест: все случаи cases.json совпали с решением функций.");
  return true;
}
