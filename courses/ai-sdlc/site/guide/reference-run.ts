// Data: the terminal of the stage "tests" with the AI. The lines come from the runs of 25 December 2026
// on a Mac in a copy of the reference repository and were copied as they came out; change them only
// after a new run. No files, no network.

import type { TerminalLine } from "./components/screens/code.ts";

const CHECK: TerminalLine = ["command", "npm run check -- --gate test"];

/** The rule broken on purpose, its "and" replaced by "or", then the same run after `git restore .`. */
export const referenceRun: readonly TerminalLine[] = [
  CHECK,
  ["fail", "FAIL  телефон «+7 900 000-00-00», провести: ожидалось False, получено True"],
  ["output", "…"],
  ["command", "git restore ."],
  CHECK,
  ["ok", "ok    телефон «», провести"],
  ["ok", "Проверено наборов входных данных функций: 18; пропусков: 0."],
] as const satisfies readonly TerminalLine[];
