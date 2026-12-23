// The page of the installation on a Mac. Only this file holds its text; commands and output come from start-page-run.ts.

import { escapeHtml } from "../../html-text.ts";
import { bslCode, commandRun, copied, pasted } from "../components/code.ts";
import { icon, type IconName } from "../components/icons.ts";
import type { GuidePage } from "../components/layout.ts";
import { type Step, steps } from "../components/lists.ts";
import { pair } from "../components/pair.ts";
import {
  BREAK,
  CLAUDE_START,
  DEMO,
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
    gives: "Код 1С работает на Mac",
    time: "15 минут",
    price: FREE,
    checked: "Кроме VS Code",
  },
  {
    id: "step-2",
    title: "2. Язык",
    icon: "code",
    gives: "Своя программа на 1С",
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
    price: '<a href="sources.html#claude">Claude</a>, от 20 $ в месяц',
    checked: "Кроме чата",
    ai: true,
  },
  {
    id: "step-4",
    title: "4. Настоящая 1С",
    icon: "box",
    gives: "Учебная 1С с базой",
    time: "около часа",
    price: "Бесплатно, нужна анкета",
  },
  {
    id: "step-5",
    title: "5. Форма",
    icon: "checks",
    gives: "Правило в форме заказа",
    time: "около часа",
    price: FREE,
  },
  {
    id: "step-6",
    title: "6. EDT",
    icon: "tree",
    gives: "Среда 1С и Напарник",
    time: "не оценивали",
    price: "Подписка 1С:ИТС",
  },
];

const cell = (name: string, html: string, kind = ""): string =>
  `<div${kind === "" ? "" : ` class="${kind}"`}><dt class="hidden-text">${name}</dt><dd>${html}</dd></div>`;

function stopHtml(stop: Stop): string {
  const { id, title, gives, time, price, checked, ai } = stop;
  const state =
    checked === undefined
      ? cell("Проверка", "Не проверено")
      : cell("Проверили мы", icon("check") + escapeHtml(checked), "cell-person");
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
  `<div class="footnote"><details><summary>Не вышло?</summary><ul>${answers.map((answer) => `<li>${answer}</li>`).join("")}</ul></details></div>`;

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
    title: "Распакуйте и подпишите, иначе macOS не запустит",
    content:
      commandRun(runs.unpack) +
      help("<code>killed</code>: повторите строку с <code>codesign</code>."),
  },
  {
    icon: "checks",
    title: "Возьмите пример и запустите тест",
    content:
      commandRun(runs.example) +
      help(
        "<code>Please tell me who you are</code>: выполните две команды из ответа Git, повторите <code>git commit</code>.",
        "Начать заново: удалите <code>~/onec-start</code>.",
      ),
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
      help(
        "<code>Ошибка в строке: N</code> или <code>Error in line N</code>: ищите здесь или выше.",
        "Нет цвета: поставьте расширение <code>Language 1C (BSL)</code>.",
      ),
  },
];

const thirdStep: readonly Step[] = [
  {
    icon: "person",
    title: "Добавьте случай последним, перед ним запятая",
    content: pair(
      pasted("VS Code: откройте файл", `${FOLDER}/cases.json`),
      pasted("cases.json", PICKUP_CASE),
    ),
  },
  {
    icon: "cross",
    title: "Сохраните, запустите тест: код старый",
    content:
      commandRun(runs.pickupMissing) +
      help(
        NOT_SAVED,
        "<code>Недопустимое состояние потока чтения JSON</code> или <code>Invalid JSON reader state</code>: нет запятой.",
      ),
  },
  {
    icon: "ai",
    title: "Откройте Claude Code, стрелкой выберите Yes",
    content:
      commandRun(CLAUDE_START) +
      note("Рисунок: порядок ответов не подтвержден.") +
      help(
        '<code>command not found: claude</code>: <a href="https://code.claude.com/docs/en/setup">установите</a>.',
        "Просит войти: войдите сами.",
      ),
  },
  {
    icon: "talk",
    title: "Отдайте задание, прочитайте и разрешите правки",
    content: pair(
      pasted("Claude Code", PROMPT),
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
    title: "Форму тест не видит, прочитайте глазами",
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
  return `<section class="part" id="${id}"><h2><span class="dot">${icon(name)}</span>${title}</h2><p>${idea}</p>${steps(list)}</section>`;
}

/** Steps nobody has run yet: one line each, closed. */
const later = (id: string, title: string, text: string): string =>
  `<li><details><summary>${title}</summary><p id="${id}">${text}</p></details></li>`;

const parts: readonly Part[] = [
  {
    id: "step-1",
    title: "1. Запустите код 1С без 1С",
    icon: "terminal",
    idea: "OneScript для 1С как Node.js для JavaScript. Пример: нет адреса, 1С предупреждает.",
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
    idea: 'Новое правило: при самовывозе адрес не нужен. России нет в <a href="sources.html#claude">списке стран Claude</a>.',
    list: thirdStep,
  },
];

const main = `<div class="hero"><h1>${HEADING}</h1>
<p class="need">Нужны: процессор Apple, VS Code, Git, Claude Code</p>
<p class="number"><b>≈1&nbsp;час</b><span>шаги 1-3,<br>оценка</span></p></div>
<div class="process">
<div class="rows" aria-hidden="true">${ROWS.map((row) => `<span>${row}</span>`).join("")}</div>
<ol class="stages">
${way.map(stopHtml).join("\n")}
</ol>
</div>
<p class="footnote">macOS 27, 23.12.2026</p>
<p class="onec-warning">${icon("warning")}<span>1С заявлена до macOS 26. На 27 работают шаги 1-3, запасной путь: <a href="https://vdsina.ru/landing/windows">аренда Windows</a> от 2&nbsp;400&nbsp;₽ в месяц.</span></p>
${parts.map(partHtml).join("\n")}
<section class="part"><h2>Дальше не проверено</h2>
<ul class="papers">
${later("step-4", "4. Поставьте настоящую 1С", '<a href="https://online.1c.ru/catalog/free/36179925/">Учебная 1С для macOS</a>: ссылка из письма живет сутки. Анкету и лицензию заполняйте сами.')}
${later("step-5", "5. Повторите правило в форме", "Создайте документ, вставьте код из шагов 1 и 3.")}
${later("step-6", "6. Решите, нужна ли EDT", '<a href="https://edt.1c.ru/docs/new/download.php">EDT</a> собрана для Intel, первой задаче не нужна. В ней <a href="sources.html#naparnik">1С:Напарник</a>.')}
${later("remove", "Как удалить", "Удалите папку <code>~/onec-start</code> и расширение VS Code.")}
</ul></section>
<script src="page-controls.js" defer></script>`;

export const start: GuidePage = {
  output: "start.html",
  heading: HEADING,
  description:
    "Шесть шагов на Mac: запустить код 1С без 1С, написать программу и поручить первую доработку ИИ.",
  main,
};
