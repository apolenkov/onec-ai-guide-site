// Steps 1 to 3 of the installation: run 1C code, write a program, give a rule to the AI. They are the same on every
// system; the commands come from start-page-systems.ts and start-page-run.ts.

import { chain, type Step, steps } from "../components/lists.ts";
import {
  bslCode,
  commandBlock,
  commandRun,
  copied,
  pasted,
  terminal,
  type TerminalLine,
} from "../components/screens/code.ts";
import { pair } from "../components/screens/pair.ts";
import { note } from "../components/speech.ts";
import {
  BREAK,
  CLAUDE_START,
  DEMO,
  FORM_CHANGE,
  GIGACHAT_PROMPT,
  NOT_IN_1C,
  PICKUP_CASE,
  promptOf,
  RULE_CHANGE,
  TEST_CHANGE,
} from "../start-page-run.ts";
import { type Block, EXTENSION_COMMAND, type Os, type System } from "../start-page-systems.ts";

/** What to do when a step fails; closed until a reader needs it. Texts are HTML. */
export const help = (...answers: readonly string[]): string =>
  `<div class="footnote"><details><summary>Ошибка?</summary><ul>${answers.map((answer) => `<li>${answer}</li>`).join("")}</ul></details></div>`;

export const list = (items: readonly Step[]): string => steps(items);

/** Where the answer under commands comes from. */
const from = ({ walk }: System): string => walk?.answer ?? "Должно быть";

const shellOf = ({ os }: System): { powershell: boolean } => ({ powershell: os === "windows" });

export const typed = (system: System, commands: readonly string[]): string =>
  commandBlock(commands, shellOf(system));

/** What a block shows of its answer; the run data keeps all of it, and the tests check that. The limit of OneScript
 * is said once, at the first step; of the broken rule the first failure and the count tell enough. */
function shown(system: System, block: Block): readonly TerminalLine[] {
  const lines = system.runs[block];
  if (block === "example") return lines;
  if (block !== "broken") return lines.filter(([, text]) => text !== NOT_IN_1C[1]);
  const failed = lines.filter(([kind]) => kind === "fail");
  return [
    ...lines.filter(([kind]) => kind === "command"),
    ...failed.slice(0, 1),
    ["output", "…"],
    ...failed.slice(-1),
  ];
}

const run = (system: System, block: Block): string =>
  commandRun(shown(system, block), { ...shellOf(system), answer: from(system) });

const saveKey = ({ key }: System): string => `${key}+S`;

/** The Mac has Git with its developer tools and looks at its version; the other two install it first. */
function gitSteps(system: System): Step[] {
  const { os, typed: more } = system;
  const version = run(system, "git");
  if (os === "mac") {
    const content =
      version +
      help(
        `Нет Git: выполните и дождитесь конца установки. Установку не запускали.${typed(system, more.git)}`,
      );
    return [{ icon: "search", title: "Git", content }];
  }
  const windows = os === "windows";
  const again = windows
    ? note("Новое окно:") + version + help("<code>git</code> не распознано: откройте еще одно.")
    : version;
  const title = windows ? "Поставьте Git" : "Поставьте Git и библиотеки";
  return [{ icon: "download", title, content: typed(system, more.prepare) + again }];
}

const UNPACK_ERROR: Record<Os, string> = {
  windows:
    'Smart App Control блокирует: исключения нет, защиту не выключайте. Пройдите шаги 1-3 на <a href="start-debian.html">Debian</a> или <a href="start.html?os=mac">Mac</a>.',
  mac: "<code>killed</code>: повторите строку с <code>codesign</code>.",
  debian: "<code>valid ICU package</code>: поставьте <code>libicu72</code>.",
};

const EXAMPLE_ERROR: Record<Os, string> = {
  windows: "Нечитаемые буквы: наберите <code>chcp 65001</code>, повторите тест.",
  mac: "<code>Permission denied</code>: повторите строку с <code>chmod</code>.",
  debian: "<code>Permission denied</code>: повторите строку с <code>chmod</code>.",
};

const SUM_ERROR: Record<Os, string> = {
  windows: "Сумма не совпала: скачайте заново.",
  mac: "Сумма не совпала: скачайте заново.",
  debian: "Ответ не «ЦЕЛ» и не «OK»: скачайте заново.",
};

function downloadStep(system: System): string {
  const mac = system.os === "mac";
  const platform = mac ? note("Apple Silicon.") : "";
  const details = mac
    ? ["<code>uname -m</code> в Терминале показывает arm64. Путь для Intel Mac не проверяли."]
    : [];
  const rerun =
    system.os === "windows"
      ? []
      : [
          "Новый test.os проверен в Debian 13 x64, OneScript 2.2.0, 25.12.2026. Установку заново не запускали.",
        ];
  return platform + run(system, "download") + help(SUM_ERROR[system.os], ...details, ...rerun);
}

export function firstStep(system: System): string {
  return list([
    ...gitSteps(system),
    {
      icon: "download",
      title: "Скачайте, сверьте сумму",
      content: downloadStep(system),
    },
    {
      icon: "box",
      title: "Распакуйте",
      content: run(system, "unpack") + help(UNPACK_ERROR[system.os]),
    },
    {
      icon: "checks",
      title: "Пример: запустите тест",
      content:
        note("Появилась ошибка: остановитесь и исправьте ее. В конце увидите 6 из 6.") +
        run(system, "example") +
        help(
          `Папка уже есть: перейдите в <code>${system.os === "windows" ? String.raw`$HOME\onec-start` : "~/onec-start"}</code>, перенесите существующие <code>onec-ai-guide-site</code> и <code>order-address</code> в новые папки и проверьте, что работа сохранена; повторите команды. Успешный первый запуск сохранит коммит.`,
          EXAMPLE_ERROR[system.os],
        ),
    },
  ]);
}

const CHEAT_SHEET = `// функция, у параметра значение по умолчанию
Функция Ф(А, Б = 1) Возврат А; КонецФункции

// условие с И, Не и веткой Иначе
Если А И Не Б Тогда … Иначе … КонецЕсли;

// перебор элементов массива
Для Каждого Х Из Числа Цикл … КонецЦикла;

// массив: создать, добавить, узнать количество элементов
Числа = Новый Массив;
Числа.Добавить(1);
Числа.Количество();

// именованные значения: Город = Пермь
Новый Структура("Город", "Пермь")

// вывести строку со значением: Заказ 5
Сообщить(СтрШаблон("Заказ %1", Н));`;

const DOWNLOAD = '<p><a href="https://code.visualstudio.com/download">Скачать VS\u00A0Code</a></p>';

const EDITOR: Record<Os, { install: (system: System) => string; lost: string }> = {
  windows: {
    install: (system) => typed(system, system.typed.vscode) + note("Откройте новое окно."),
    lost: "<code>code</code> не распознано: откройте новое окно.",
  },
  mac: {
    install: () =>
      DOWNLOAD + chain(["Applications", "Cmd+Shift+P", "shell command", "Install 'code'"]),
    lost: "<code>command not found: code</code>: повторите команду в VS\u00A0Code.",
  },
  debian: {
    install: (system) =>
      DOWNLOAD +
      typed(system, system.typed.vscode) +
      note("Спросит про репозиторий Microsoft: Да."),
    lost: "apt не находит файл: в cd укажите в кавычках путь к папке с .deb и повторите.",
  },
};

/** Windows says it at the step itself; the step of the Mac was run, but not this part of it. */
const notRunOnMac = ({ os }: System, what: string): string => (os === "mac" ? note(what) : "");

/** What VS Code asks when it opens the first file; without the trust the code stays gray. */
const TRUST = ["Continue without Signing In", "Manage", "Trust", "Trust Folder & Continue"];

function editorStep(system: System): Step {
  const { install, lost } = EDITOR[system.os];
  return {
    icon: "download",
    title: "VS Code и цвета 1С",
    content:
      install(system) +
      typed(system, [EXTENSION_COMMAND]) +
      "<p>Когда откроете файл из папки шага 1:</p>" +
      chain(TRUST) +
      note("Увидите цветные .bsl и .os. До Trust код серый, в желтых рамках.") +
      notRunOnMac(system, "VS Code не запускали.") +
      help(lost),
  };
}

function breakStep(system: System): Step {
  return {
    icon: "code",
    title: "Сломайте правило: вместо И напишите Или",
    content: pair(
      typed(system, [`cd ${system.folder}`, "code common-module.bsl"]),
      bslCode({ title: "common-module.bsl", ...BREAK }),
    ),
  };
}

function programStep(system: System): Step {
  const home = system.os === "windows" ? String.raw`cd $HOME\onec-start` : "cd ~/onec-start";
  const files = pair(
    copied(bslCode({ title: "demo.os", code: DEMO, whole: true })),
    bslCode({ title: "Синтаксис 1С", code: CHEAT_SHEET, folded: true }),
    { arrow: false },
  );
  const lost = help(
    "<code>Ошибка в строке: N</code> или <code>Error in line N</code>: ищите выше.",
  );
  return {
    icon: "code",
    title: `Вставьте программу, ${saveKey(system)}, запустите`,
    content: typed(system, [home, "code demo.os"]) + files + run(system, "demo") + lost,
  };
}

export function secondStep(system: System): string {
  const save = saveKey(system);
  return list([
    editorStep(system),
    breakStep(system),
    {
      icon: "cross",
      title: `${save}, запустите тест`,
      content: run(system, "broken") + help(`Все <code>ok</code>: нажмите ${save}.`),
    },
    { icon: "check", title: "Верните файл", content: run(system, "restored") },
    programStep(system),
  ]);
}

function askStep(system: System): Step {
  return {
    icon: "talk",
    title: "Попросите GigaChat",
    content:
      '<p><a href="https://giga.chat">giga.chat</a></p>' +
      pasted("Запрос", GIGACHAT_PROMPT, { ai: true }) +
      chain(["Вставить модуль", "Отправить", "Ответ в файл", saveKey(system)]),
  };
}

function callsStep(system: System): Step {
  return {
    icon: "search",
    title: `Поправьте два вызова, ${saveKey(system)} в каждом`,
    content:
      typed(system, [`cd ${system.folder}`, "code test.os", "code form-module.bsl"]) +
      pair(
        copied(bslCode({ title: "test.os", ...TEST_CHANGE, whole: true })),
        copied(bslCode({ title: "form-module.bsl", ...FORM_CHANGE, whole: true })),
        { arrow: false },
      ) +
      note("Строку с «−» замените строкой с «+»: кнопка копирует новую."),
  };
}

function checkStep(system: System): Step {
  // The mark at the end stands for the diff, which this block does not run.
  const answer = shown(system, "pickupDone")
    .filter(([kind]) => kind !== "command")
    .slice(0, -1);
  const checked =
    system.walk === undefined
      ? ""
      : note("Вызовы поправили руками. Ответ GigaChat на эту задачу не проверяли.");
  return {
    icon: "checks",
    title: "Запустите тест",
    content:
      pair(typed(system, [`cd ${system.folder}`, system.test]), terminal(answer, from(system))) +
      checked +
      help("Тест падает на модуле: уберите лишний текст из чата."),
  };
}

/** The way without Claude: the chat of a browser gets the module, the reader changes the two calls by hand. */
function gigaChatPath(system: System): string {
  const copy: Step = {
    icon: "code",
    title: "Скопируйте модуль",
    content:
      typed(system, [`cd ${system.folder}`, "code common-module.bsl"]) +
      chain([`${system.key}+A`, `${system.key}+C`]),
  };
  return list([copy, askStep(system), callsStep(system), checkStep(system)]);
}

function installStep(system: System): Step {
  const lost =
    system.os === "windows"
      ? [
          "<code>irm</code> не распознано: это CMD, откройте PowerShell.",
          "<code>claude</code> не распознано: выполните команду из «Setup notes» установщика, откройте новое окно.",
        ]
      : [
          `<code>${system.os === "debian" ? "claude: команда не найдена" : "command not found: claude"}</code>: выполните и откройте новое окно.${typed(system, system.typed.path)}`,
        ];
  return {
    icon: "ai",
    title: "Поставьте Claude Code",
    content:
      typed(system, system.typed.claude) +
      notRunOnMac(system, "Установку не запускали.") +
      help(...lost),
  };
}

function openStep(system: System): Step {
  const screen = commandRun(
    [
      ["command", `cd ${system.folder}`],
      ["command", "claude"],
      ...CLAUDE_START.filter(([kind]) => kind !== "command"),
    ],
    { ...shellOf(system), answer: "Рисунок" },
  );
  return {
    icon: "terminal",
    title: "В новом окне: запустите, войдите, выберите Yes",
    content: screen + note("Порядок ответов не проверен."),
  };
}

function reviewSteps(system: System): Step[] {
  return [
    {
      icon: "checks",
      title: "Наберите /exit, проверьте сами",
      content:
        run(system, "pickupDone") +
        help(
          "Сначала посмотрите <code>git diff</code>. Следующая команда вернет файлы целиком и сотрет ваши правки. Если они не нужны: <code>git restore common-module.bsl form-module.bsl test.os</code>",
        ),
    },
    {
      icon: "search",
      title: "Тест не видит форму: прочитайте",
      content: bslCode({ title: "form-module.bsl", ...FORM_CHANGE, whole: true }),
    },
  ];
}

function claudePath(system: System): string {
  const task: Step = {
    icon: "talk",
    title: "Отдайте задание, разрешите правки",
    content: pair(
      pasted("Claude Code", promptOf(system.test), { ai: true }),
      bslCode({ title: "common-module.bsl", ...RULE_CHANGE }),
    ),
  };
  return list([installStep(system), openStep(system), task, ...reviewSteps(system)]);
}

/** One of two ways; opening one closes the other. */
const way = (title: string, html: string, open = ""): string =>
  `<details class="choice" name="ai-way"${open}><summary>${title}</summary>${html}</details>`;

function caseSteps(system: System): Step[] {
  return [
    {
      icon: "person",
      title: `Добавьте случай в конец cases, после запятой, ${saveKey(system)}`,
      content: pair(
        typed(system, [`cd ${system.folder}`, "code cases.json"]),
        pasted("cases.json", PICKUP_CASE),
      ),
    },
    {
      icon: "cross",
      title: "Запустите тест: код старый",
      content:
        run(system, "pickupMissing") +
        help("<code>Invalid JSON reader state</code> или ошибка чтения JSON: нет запятой."),
    },
  ];
}

export function thirdStep(system: System): string {
  return (
    list(caseSteps(system)) +
    note("Выберите один вариант: GigaChat или Claude Code.") +
    way("GigaChat: из России", gigaChatPath(system), " open") +
    way("Claude Code: 20 $ в месяц, России нет", claudePath(system)) +
    list([
      {
        icon: "check",
        title: "Сохраните работу",
        content:
          note(
            "Только после теста: 4 строки, 8 наборов, 0 пропусков. Если нет — вернитесь к правке.",
          ) + run(system, "commit"),
      },
    ])
  );
}
