// Вывод скопирован без правок 25 декабря 2026 года на Mac из копии эталонного репозитория.
// Меняйте строки только после нового запуска.
import type { TerminalLine } from "./components/screens/code.ts";

const CHECK: TerminalLine = ["command", "npm run check -- --gate test"];

/** Сознательно заменили «и» на «или», чтобы показать, как тест ловит ошибку. */
export const referenceRun: readonly TerminalLine[] = [
  CHECK,
  ["fail", "FAIL  телефон «+7 900 000-00-00», провести: ожидалось False, получено True"],
  ["output", "…"],
  ["command", "git restore ."],
  CHECK,
  ["ok", "ok    телефон «», провести"],
  ["ok", "Проверено наборов входных данных функций: 18; пропусков: 0."],
] as const satisfies readonly TerminalLine[];
