// Data: what was run on a Mac for start.html. The page shows these lines, so it cannot differ from the run.
// Change a line only after a new run of the blocks in their order. No files, no network.
// The original Mac run: 23 December 2026, macOS 27.3, Apple M3 Max, OneScript 2.2.0, an empty home folder.
// Not run: the windows of VS Code and Claude Code. The edits were made in the files, the one of the AI by a model of
// Claude from the prompt below. "…" stands for the output that is left out. The lines of git before the first commit were
// run on the same day apart from the rest, in an empty home folder: they print nothing, so the answers did not change.
// "git --version" of the first step was run apart too.
// On 25 December 2026 the changed test.os was rerun in isolated copies on Debian 13 x64, OneScript 2.2.0:
// example 3 rows/6 calls (0), broken 3 mismatches (1), restored 3/6 (0), demo 900/0 (0),
// pickupMissing 2 mismatches (1), pickupDone 4/8 (0). All printed lines matched; edits were manual.
// Mac, Debian 12, Windows installation, actual AI and 1C platform were not repeated.

import type { TerminalLine } from "./components/screens/code.ts";

/** The digests of the files of examples/order-address the OneScript blocks were rerun with. */
export const RUN_FILES = {
  "test.os": "805f4cc8018f902c1f374aadea633acfcba8ead3d83cbd1cb3184c60a773642b",
  "cases.json": "eac96d7190e652adbcb4c0885ea094307afd29efe29bbc9146de550077f0565a",
  "common-module.bsl": "60f868a35d776bc5c0bd1b33eb426cd858a3507cb4c654eb3a7bac95ea5fc1db",
} as const;

export const ARCHIVE = "OneScript-2.2.0-osx-arm64.zip";
const ARCHIVE_SHA256 = "c1869194b2fd1935b9ca190dc0604426f6b1f4a43729b287b38133a16dc3b744";

const OPEN_EXAMPLE: TerminalLine = ["command", "cd ~/onec-start/order-address"];
const TEST: TerminalLine = ["command", "../onescript/bin/oscript test.os"];
export const PICKUP_RECEIPT =
  "Проверено строк: 4; наборов входных данных функции: 8; пропусков: 0.";
const CUT: TerminalLine = ["output", "…"];
export const NOT_IN_1C: TerminalLine = [
  "output",
  "Форма, запись и проведение на платформе 1С не выполнялись.",
];

const FIRST_PASSED: readonly TerminalLine[] = [
  ["ok", "ok    Заполнен, провести [адрес «ул. Учебная, 1»]"],
  ["ok", "ok    Пустой, провести [адрес «»]"],
  ["ok", "ok    Пустой, провести [адрес «   »]"],
  ["ok", "ok    Любой, записать черновик [адрес «ул. Учебная, 1»]"],
  ["ok", "ok    Любой, записать черновик [адрес «»]"],
  ["ok", "ok    Любой, записать черновик [адрес «   »]"],
];

/** Commands and their output, in the order of the page. */
export const runs = {
  git: [
    ["command", "git --version"],
    ["ok", "git version 2.54.0 (Apple Git-157)"],
  ],
  download: [
    ["command", "mkdir -p ~/onec-start && cd ~/onec-start"],
    [
      "command",
      `curl -LO https://github.com/EvilBeaver/OneScript/releases/download/v2.2.0/${ARCHIVE}`,
    ],
    ["command", `echo "${ARCHIVE_SHA256}  ${ARCHIVE}" | shasum -a 256 -c`],
    CUT,
    ["ok", `${ARCHIVE}: OK`],
  ],
  unpack: [
    ["command", `ditto -x -k ${ARCHIVE} onescript`],
    ["command", "chmod +x onescript/bin/oscript"],
    ["command", "codesign -s - onescript/bin/oscript"],
    ["command", "onescript/bin/oscript -version"],
    ["ok", "2.2.0"],
  ],
  example: [
    ["command", "git clone --depth 1 https://github.com/apolenkov/onec-ai-guide-site.git"],
    ["command", "cp -R onec-ai-guide-site/examples/order-address order-address"],
    ["command", "cd order-address"],
    ["command", "git init"],
    ["command", 'git config user.name "Student"'],
    ["command", 'git config user.email "student@example.invalid"'],
    ["command", 'git add . && git commit -m "start"'],
    TEST,
    CUT,
    ...FIRST_PASSED,
    ["ok", "Проверено строк: 3; наборов входных данных функции: 6; пропусков: 0."],
    NOT_IN_1C,
  ],
  broken: [
    OPEN_EXAMPLE,
    TEST,
    ["fail", "FAIL  Заполнен, провести [адрес «ул. Учебная, 1»]: ожидалось False, получено True"],
    ["ok", "ok    Пустой, провести [адрес «»]"],
    ["ok", "ok    Пустой, провести [адрес «   »]"],
    ["ok", "ok    Любой, записать черновик [адрес «ул. Учебная, 1»]"],
    ["fail", "FAIL  Любой, записать черновик [адрес «»]: ожидалось False, получено True"],
    ["fail", "FAIL  Любой, записать черновик [адрес «   »]: ожидалось False, получено True"],
    ["fail", "Не совпало проверок: 3"],
  ],
  restored: [
    OPEN_EXAMPLE,
    ["command", "git restore common-module.bsl"],
    TEST,
    CUT,
    ["ok", "Проверено строк: 3; наборов входных данных функции: 6; пропусков: 0."],
    NOT_IN_1C,
  ],
  demo: [
    ["command", "cd ~/onec-start"],
    ["command", "onescript/bin/oscript demo.os"],
    ["ok", "Заказ 1: доставка 900"],
    ["ok", "Заказ 2: доставка 0"],
  ],
  pickupMissing: [
    OPEN_EXAMPLE,
    TEST,
    CUT,
    ["fail", "FAIL  Пустой, провести, самовывоз [адрес «»]: ожидалось False, получено True"],
    ["fail", "FAIL  Пустой, провести, самовывоз [адрес «   »]: ожидалось False, получено True"],
    ["fail", "Не совпало проверок: 2"],
  ],
  pickupDone: [
    OPEN_EXAMPLE,
    TEST,
    ["command", "git --no-pager diff"],
    CUT,
    ["ok", "ok    Пустой, провести, самовывоз [адрес «»]"],
    ["ok", "ok    Пустой, провести, самовывоз [адрес «   »]"],
    ["ok", PICKUP_RECEIPT],
    NOT_IN_1C,
    CUT,
  ],
  commit: [
    OPEN_EXAMPLE,
    ["command", 'git commit -am "Pickup needs no address"'],
    CUT,
    ["output", " 4 files changed, …"],
  ],
} satisfies Record<string, readonly TerminalLine[]>;

/** The start of Claude Code: drawn, not run. The order of the two answers was not confirmed. */
export const CLAUDE_START: readonly TerminalLine[] = [
  OPEN_EXAMPLE,
  ["command", "claude"],
  ["output", "❯ No, exit"],
  ["ok", "  Yes, I trust this folder"],
];

/** The file of step 2. */
export const DEMO = `// Стоимость доставки: функция, условие, цикл, массив и структура.
Функция СтоимостьДоставки(Адрес, Вес = 1)
	Если ПустаяСтрока(Адрес) Тогда
		Возврат 0;
	ИначеЕсли Вес > 10 Тогда
		Возврат 900;
	Иначе
		Возврат 300;
	КонецЕсли;
КонецФункции

Заказы = Новый Массив;
Заказы.Добавить(Новый Структура("Номер, Адрес, Вес", 1, "ул. Учебная, 1", 12));
Заказы.Добавить(Новый Структура("Номер, Адрес, Вес", 2, "", 3));

Для Каждого Заказ Из Заказы Цикл
	Сумма = СтоимостьДоставки(Заказ.Адрес, Заказ.Вес);
	Сообщить(СтрШаблон("Заказ %1: доставка %2", Заказ.Номер, Сумма));
КонецЦикла;`;

/** The case the reader adds to cases.json before the AI starts. */
export const PICKUP_CASE = `{
  "address": "Пустой",
  "action": "Провести",
  "delivery": "Самовывоз",
  "outcome": "Проводит заказ без предупреждения",
  "warns": false
}`;

/** The prompt of step 3; `test` is the command of the test as the system of the reader types it. */
export const promptOf = (test: string): string =>
  "Ты в папке с учебным примером на языке 1С. Сейчас при проведении заказа без адреса форма " +
  "предупреждает менеджера. Новое правило: при самовывозе адрес не нужен, предупреждения нет. " +
  "Я уже добавил в cases.json случай с полем delivery, этот файл не меняй. " +
  "В common-module.bsl добавь функции НужноПредупреждение третий обязательный параметр " +
  "Самовывоз (Булево) и опиши его в комментарии. " +
  "В test.os передавай его из случая: Истина, если delivery равно «Самовывоз», и Ложь, если поля " +
  "delivery нет. В form-module.bsl передавай Объект.Самовывоз. Больше ничего не меняй. " +
  `Потом выполни ${test} и покажи вывод. ` +
  "Если что-то неясно, сначала спроси.";

/** The task for GigaChat in the chat of a browser: it gets the module and gives it back. GigaChat was not asked. */
export const GIGACHAT_PROMPT =
  "Это общий модуль на языке 1С. Добавь функции НужноПредупреждение третий обязательный параметр " +
  "Самовывоз (Булево) и опиши его в комментарии. При самовывозе функция возвращает Ложь. " +
  "Больше ничего не меняй. Верни весь модуль.";

/** The same task for 1C:Naparnik in EDT, step 6: only the module. Not run. */
export const EDT_PROMPT =
  "В функцию НужноПредупреждение добавь третий обязательный параметр Самовывоз (Булево). " +
  "При самовывозе адрес не нужен, предупреждения нет. Больше ничего не меняй.";

interface Change {
  code: string;
  added: readonly string[];
  removed: readonly string[];
}

/** What the reader changes by hand in step 1 to see the test fail. */
export const BREAK: Change = {
  code: `Функция НужноПредупреждение(АдресДоставки, Проведение) Экспорт

	Возврат Проведение
		И ПустаяСтрока(АдресДоставки);
		Или ПустаяСтрока(АдресДоставки);`,
  removed: ["И ПустаяСтрока(АдресДоставки);"],
  added: ["Или ПустаяСтрока(АдресДоставки);"],
};

const OLD_SIGNATURE = "Функция НужноПредупреждение(АдресДоставки, Проведение) Экспорт";
const NEW_SIGNATURE = "Функция НужноПредупреждение(АдресДоставки, Проведение, Самовывоз) Экспорт";

/** The rule after the edit of the AI, from the difference of the run. */
export const RULE_CHANGE: Change = {
  code: `${OLD_SIGNATURE}
${NEW_SIGNATURE}

	Возврат Проведение
		И Не Самовывоз
		И ПустаяСтрока(АдресДоставки);`,
  removed: [OLD_SIGNATURE],
  added: [NEW_SIGNATURE, "И Не Самовывоз"],
};

const CALL = "Если Не ЗаказыПокупателейКлиентСервер.НужноПредупреждение";
const OLD_CALL = `${CALL}(Объект.АдресДоставки, Проведение) Тогда`;
const NEW_CALL = `${CALL}(Объект.АдресДоставки, Проведение, Объект.Самовывоз) Тогда`;

/** The call from the form after the edit of the AI; the test does not run it. */
export const FORM_CHANGE: Change = {
  code: `${OLD_CALL}\n${NEW_CALL}`,
  removed: [OLD_CALL],
  added: [NEW_CALL],
};

const OLD_CHECK = "Получено = Модуль.НужноПредупреждение(АдресДоставки, Проведение);";
const NEW_CHECK =
  'Получено = Модуль.НужноПредупреждение(АдресДоставки, Проведение, СтрНайти(Случай, "самовывоз") > 0);';

/** The line of test.os a reader of the way with GigaChat changes by hand. */
export const TEST_CHANGE: Change = {
  code: `${OLD_CHECK}\n${NEW_CHECK}`,
  removed: [OLD_CHECK],
  added: [NEW_CHECK],
};
