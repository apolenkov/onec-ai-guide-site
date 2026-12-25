// Self-test: corruption of a copy must break each check, and the linter must give the exact rule.
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

import { COMMON_MODULE, copyTree, fail, FORM_MODULE, type Tools } from "./core.ts";
import { checkFormat } from "./format.ts";
import { checkLint } from "./lint.ts";
import { checkOscriptTest } from "./run-test.ts";

/** The linter rule about the outdated notification call; the procedure is inserted inside the region. */
const DEPRECATED_RULE = "DeprecatedMessage";
const OUTDATED_INSIDE = `Процедура ПроверкаЛинтера() Экспорт\n\tСообщить("самопроверка");\nКонецПроцедуры\n\n#КонецОбласти`;

/** Strings --self-test corrupts in a copy; each must exist in the solution. */
const CORRUPTIONS: readonly [readonly [string, string], string][] = [
  [["Проведение И ПустаяСтрока(Телефон)", "Проведение Или ПустаяСтрока(Телефон)"], COMMON_MODULE],
  [["\tПроведение = ПараметрыЗаписи", "    Проведение = ПараметрыЗаписи"], FORM_MODULE],
  [["#КонецОбласти", OUTDATED_INSIDE], COMMON_MODULE],
];

function corruptExample(source: string): void {
  for (const [[original, broken], relative] of CORRUPTIONS) {
    const file = path.join(source, relative);
    const text = readFileSync(file, "utf8");
    const corrupted = text.replace(original, broken);
    if (corrupted === text)
      fail(`Самопроверка: в ${path.basename(file)} не найден ожидаемый текст правила.`);
    writeFileSync(file, corrupted);
  }
}

/** A copy that fails before the corruption proves nothing. */
function aliveBeforeCorruption(copy: string, tools: Tools): boolean {
  return (
    checkFormat(copy, tools, false) && checkLint(copy, tools).ok && checkOscriptTest(copy, tools)
  );
}

interface Checks {
  readonly formatOk: boolean;
  readonly lintOk: boolean;
  readonly testOk: boolean;
  readonly codes: readonly string[];
}

function missedAfterCorruption(checks: Checks): string[] {
  const missed: string[] = [];
  if (checks.formatOk) missed.push("формат не упал");
  if (checks.lintOk) missed.push("линтер не упал");
  if (checks.testOk) missed.push("тест не упал");
  if (!checks.codes.includes(DEPRECATED_RULE)) {
    missed.push(`линтер не дал правило ${DEPRECATED_RULE}`);
  }
  return missed;
}

export function runSelfTest(sourceDir: string, tools: Tools): boolean {
  const copy = copyTree(sourceDir, "order-phone-self-");
  try {
    if (!aliveBeforeCorruption(copy, tools)) {
      console.error("Самопроверка не запускается: проверки падают ещё до порчи копии.");
      return false;
    }
    corruptExample(copy);
    const formatOk = checkFormat(copy, tools, false);
    const lint = checkLint(copy, tools);
    const testOk = checkOscriptTest(copy, tools);
    const missed = missedAfterCorruption({
      formatOk,
      lintOk: lint.ok,
      testOk,
      codes: lint.codes,
    });
    if (missed.length > 0) {
      console.error(`Самопроверка не прошла: ${missed.join(", ")} на испорченной копии.`);
      return false;
    }
    console.log("Самопроверка: формат, линтер и тест упали на испорченной копии, как и задумано.");
    return true;
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
}
