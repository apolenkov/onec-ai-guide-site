// The page of the installation on a Mac. Only this file holds its text; commands and output come from start-page-run.ts.

import { escapeHtml, nameHtml } from "../../html-text.ts";
import { bslCode, commandRun, copied, pasted } from "../components/code.ts";
import { icon, type IconName } from "../components/icons.ts";
import type { GuidePage } from "../components/layout.ts";
import { routes, type Step, steps } from "../components/lists.ts";
import { pair } from "../components/pair.ts";
import { button } from "../components/speech.ts";
import {
  BREAK,
  CLAUDE_START,
  DEMO,
  EDT_PROMPT,
  FORM_CHANGE,
  PICKUP_CASE,
  PROMPT,
  RULE_CHANGE,
  runs,
} from "../start-page-run.ts";

const HEADING = "Установка на Mac: первая задача в 1С с ИИ";
const ROWS = ["Что получится", "Время", "Цена", "Проверили мы"];

interface Stop {
  /** The place on the page: an id inside a closed block opens it. */
  id: string;
  title: string;
  icon: IconName;
  gives: string;
  time: string;
  /** HTML: the name of a tool leads to the page of sources. */
  price: string;
  /** What of the step was run; a step without it was not. */
  checked?: string;
  /** The step where the AI works. */
  ai?: true;
}

const FREE = "Бесплатно";

const way: readonly Stop[] = [
  {
    id: "step-1",
    title: "1. Код 1С",
    icon: "terminal",
    gives: "Код 1С работает",
    time: "15 минут",
    price: FREE,
    checked: "Кроме VS Code",
  },
  {
    id: "step-2",
    title: "2. Язык",
    icon: "code",
    gives: "Своя программа",
    time: "15 минут",
    price: FREE,
    checked: "Кроме VS Code",
  },
  {
    id: "step-3",
    title: "3. Задача ИИ",
    icon: "ai",
    gives: "ИИ дописал правило",
    time: "20-30 минут",
    price: '<a href="sources.html#claude">Claude</a>, 20&nbsp;$ в месяц',
    checked: "Кроме чата",
    ai: true,
  },
  {
    id: "step-4",
    title: "4. Настоящая 1С",
    icon: "box",
    gives: "1С с базой",
    time: "час, оценка",
    price: "Бесплатно, анкета",
  },
  {
    id: "step-5",
    title: "5. Форма",
    icon: "checks",
    gives: "Правило в форме заказа",
    time: "час, оценка",
    price: FREE,
  },
  {
    id: "step-6",
    title: "6. Напарник",
    icon: "ai",
    gives: "ИИ дописал правило",
    time: "не оценивали",
    price: '<a href="sources.html#naparnik">1С:ИТС</a>; цену EDT не проверяли',
    ai: true,
  },
];

/** The name of a row is read on a phone; on a wide screen it stands once, left of the way. */
const cell = (name: string, html: string, kind = ""): string =>
  `<div${kind === "" ? "" : ` class="${kind}"`}><dt class="row-name">${name}</dt><dd>${html}</dd></div>`;

function stopHtml(stop: Stop): string {
  const { id, title, gives, time, price, checked, ai } = stop;
  const state =
    checked === undefined
      ? cell("Проверка", "Не проверено")
      : cell("Проверили мы", icon("check") + escapeHtml(checked), "cell-checked");
  return `<li${checked === undefined ? ' class="unchecked"' : ""}>
<h2><a href="#${id}"><span class="dot">${icon(stop.icon)}</span><span class="stage-name">${escapeHtml(title)}</span></a></h2>
<dl>
${cell("Получится", escapeHtml(gives), ai === true ? "cell-made-by-ai" : "cell-onec")}
${cell("Время", time)}
${cell("Цена", price)}
${state}
</dl>
</li>`;
}

/** What to do when a step fails; closed until a reader needs it. Texts are HTML. */
const help = (...answers: readonly string[]): string =>
  `<div class="footnote"><details><summary>Ошибка?</summary><ul>${answers.map((answer) => `<li>${answer}</li>`).join("")}</ul></details></div>`;

/** One line under a picture. */
const note = (text: string): string => `<p class="footnote">${text}</p>`;

const FOLDER = "~/onec-start/order-address";
const NOT_SAVED = "Все <code>ok</code>: файл не сохранен, нажмите Cmd+S.";

const firstStep: readonly Step[] = [
  {
    icon: "download",
    title: "Скачайте и сверьте сумму",
    content: commandRun(runs.download) + help("<code>FAILED</code>: скачайте заново."),
  },
  {
    icon: "box",
    title: "Распакуйте и подпишите",
    content:
      commandRun(runs.unpack) +
      help("<code>killed</code>: повторите строку с <code>codesign</code>."),
  },
  {
    icon: "checks",
    title: "Возьмите пример, запустите тест",
    content:
      commandRun(runs.example) +
      help("<code>Please tell me who you are</code>: выполните команды из ответа Git."),
  },
  {
    icon: "code",
    title: "Сломайте правило: вместо И напишите Или",
    content: pair(
      pasted(
        "VS Code: Cmd+O, Shift+Cmd+G, вставьте путь, дважды Enter",
        `${FOLDER}/common-module.bsl`,
      ),
      bslCode({ title: "common-module.bsl", ...BREAK }),
    ),
  },
  {
    icon: "cross",
    title: "Сохраните файл, запустите тест",
    content:
      commandRun(runs.broken) +
      note("На русском Mac: <code>Нет</code>, <code>Да</code>.") +
      help(NOT_SAVED),
  },
  { icon: "check", title: "Верните файл", content: commandRun(runs.restored) },
];

const CHEAT_SHEET = `// function f(a, b = 1) { return a; }
Функция Ф(А, Б = 1) Возврат А; КонецФункции

// if (a && !b) { } else { }
Если А И Не Б Тогда … Иначе … КонецЕсли;

// for (const x of list) { }
Для Каждого Х Из Список Цикл … КонецЦикла;

// const list = []; list.push(1); list.length
Список = Новый Массив;
Список.Добавить(1);
Список.Количество();

// { city: "Пермь" }
Новый Структура("Город", "Пермь")

// console.log(\`Заказ \${n}\`)
Сообщить(СтрШаблон("Заказ %1", Н));`;

const secondStep: readonly Step[] = [
  {
    icon: "code",
    title: "Создайте demo.os",
    content: pair(
      copied(bslCode({ title: "VS Code: Cmd+N, вставить, Cmd+S, папка ~/onec-start", code: DEMO })),
      bslCode({ title: "Шпаргалка: TypeScript и 1С", code: CHEAT_SHEET }),
      { arrow: false },
    ),
  },
  {
    icon: "terminal",
    title: "Запустите",
    content:
      commandRun(runs.demo) +
      help("<code>Ошибка в строке: N</code> или <code>Error in line N</code>: ищите выше."),
  },
];

const thirdStep: readonly Step[] = [
  {
    icon: "person",
    title: "Добавьте случай последним, после запятой",
    content: pair(pasted("VS Code", `${FOLDER}/cases.json`), pasted("cases.json", PICKUP_CASE)),
  },
  {
    icon: "cross",
    title: "Сохраните, запустите тест: код старый",
    content:
      commandRun(runs.pickupMissing) +
      help(
        "<code>Недопустимое состояние потока чтения JSON</code> или <code>Invalid JSON reader state</code>: нет запятой.",
      ),
  },
  {
    icon: "ai",
    title: "Откройте Claude Code, выберите Yes",
    content:
      commandRun(CLAUDE_START) +
      note("Рисунок: порядок не проверен.") +
      help(
        '<code>command not found: claude</code>: <a href="https://code.claude.com/docs/en/setup">установите</a>.',
      ),
  },
  {
    icon: "talk",
    title: "Отдайте задание, разрешите правки",
    content: pair(
      pasted("Claude Code", PROMPT, { ai: true }),
      bslCode({ title: "common-module.bsl", ...RULE_CHANGE }),
    ),
  },
  {
    icon: "checks",
    title: "Наберите /exit, проверьте сами",
    content:
      commandRun(runs.pickupDone) +
      help("ИИ изменил лишнее: <code>git restore common-module.bsl form-module.bsl test.os</code>"),
  },
  {
    icon: "search",
    title: "Тест не видит форму: прочитайте",
    content: bslCode({ title: "form-module.bsl", ...FORM_CHANGE }),
  },
  { icon: "check", title: "Сохраните работу", content: commandRun(runs.commit) },
];

interface Part {
  id: string;
  title: string;
  icon: IconName;
  /** One line under the title, HTML. */
  idea: string;
  list: readonly Step[];
}

function partHtml({ id, title, icon: name, idea, list }: Part): string {
  return `<section class="part" id="${id}"><h2><span class="dot">${icon(name)}</span>${title}</h2><p>${idea}</p>${steps(list, { inPart: true })}<p class="return"><a class="back" href="#way">${icon("up")}К шагам</a></p></section>`;
}

/** Steps nobody has run yet: one line each, closed. */
const later = (id: string, title: string, html: string): string =>
  `<li><details><summary>${title}</summary><div id="${id}">${html}</div></details></li>`;

const text = (html: string): string => `<p>${html}</p>`;
const name = (word: string): string => `<code>${nameHtml(word)}</code>`;

const formSteps: readonly Step[] = [
  {
    icon: "tree",
    title: "Создайте в Конфигураторе",
    content: text(
      `Документ ${name("ЗаказПокупателя")} с реквизитами ${name("АдресДоставки")} и ${name("Самовывоз")}, общий модуль ${name("ЗаказыПокупателейКлиентСервер")}`,
    ),
  },
  { icon: "code", title: "Вставьте код шагов 1 и 3 в модуль и форму", content: "" },
  { icon: "terminal", title: "Fn+F7 обновит базу, Fn+F5 запустит", content: "" },
];

const edtSteps: readonly Step[] = [
  {
    icon: "download",
    title: "Поставьте Rosetta\u00A02, затем EDT",
    content: text(
      '<a href="https://edt.1c.ru/docs/new/download.php">EDT</a> собрана для Intel, о процессорах Apple 1С не пишет. Скачивание по учетной записи.',
    ),
  },
  {
    icon: "ai",
    title: "Включите Напарника",
    content: text(
      'EDT 2025.1+: Окно, Параметры, 1С:Напарник, ключ из 1С:ИТС. <a href="https://code.1c.ai/support/">Руководство</a>',
    ),
  },
  { icon: "code", title: "Создайте общий модуль, вставьте код шага 1", content: "" },
  {
    icon: "talk",
    title: "Отдайте задание, сверьте ответ",
    content: pair(
      pasted("1С:Напарник", EDT_PROMPT, { ai: true }),
      bslCode({ title: "Должно получиться", ...RULE_CHANGE }),
    ),
  },
];

const parts: readonly Part[] = [
  {
    id: "step-1",
    title: "1. Запустите код 1С без 1С",
    icon: "terminal",
    idea: "OneScript для 1С как Node.js для JavaScript.",
    list: firstStep,
  },
  {
    id: "step-2",
    title: "2. Напишите программу на 1С",
    icon: "code",
    idea: "Типы не пишут, регистр не важен, сравнивают одним знаком =.",
    list: secondStep,
  },
  {
    id: "step-3",
    title: "3. Поручите задачу Claude Code",
    icon: "ai",
    idea: "Новое правило: при самовывозе адрес не нужен.",
    list: thirdStep,
  },
];

const ways = routes([
  {
    who: '<a href="sources.html#claude">Claude доступен</a>',
    stops: [{ step: 1 }, { step: 2 }, { step: 3, ai: true }],
  },
  {
    who: "Из России",
    stops: [{ step: 1 }, { step: 2 }, { step: 6, ai: true, unchecked: true }],
    note: "шаг 6 не проверен",
  },
]);

const main = `<div class="hero"><h1>${HEADING}</h1>
<p class="need">Нужны: процессор Apple, VS Code, Git</p>
<p class="number"><b>≈1&nbsp;час</b><span>шаги 1-3,<br>оценка</span></p></div>
${ways}
<div class="process" id="way">
<div class="rows" aria-hidden="true">${ROWS.map((row) => `<span>${row}</span>`).join("")}</div>
<ol class="stages">
${way.map(stopHtml).join("\n")}
</ol>
</div>
<p class="footnote">Проверено на macOS 27, 23.12.2026</p>
${parts.map(partHtml).join("\n")}
<section class="part"><h2>Дальше не проверено</h2>
<p class="onec-warning">${icon("warning")}<span>1С заявлена до macOS 26. Запасной путь: <a href="https://vdsina.ru/landing/windows">аренда Windows</a> от 2&nbsp;vCPU и 4&nbsp;ГБ, цена на сайте.</span></p>
<ul class="papers">
${later("step-4", "4. Поставьте настоящую 1С", text('<a href="https://online.1c.ru/catalog/free/36179925/">Учебная 1С для macOS</a>: ссылка из письма живет сутки.'))}
${later("step-5", "5. Повторите правило в форме", steps(formSteps, { inPart: true }))}
${later("step-6", "6. Напарник в EDT", steps(edtSteps, { inPart: true }))}
${later("remove", "Как удалить", text("Удалите папку <code>~/onec-start</code>."))}
</ul></section>
${button("index.html", "К процессу")}
<script src="page-controls.js" defer></script>`;

export const start: GuidePage = {
  output: "start.html",
  heading: HEADING,
  description:
    "Шесть шагов на Mac: запустить код 1С без 1С, написать программу и поручить первую доработку ИИ.",
  main,
};
