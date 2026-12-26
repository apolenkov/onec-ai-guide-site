// The installation from nothing on three systems: one view, a page for each system, a map of six steps and one step open.
// Only the files pages/start*.ts hold the texts; the commands come from start-page-systems.ts and start-page-run.ts.

import { escapeHtml } from "../../html-text.ts";
import { icon, type IconName } from "../components/icons.ts";
import type { GuidePage } from "../components/layout.ts";
import { osSwitch } from "../components/screens/os-switch.ts";
import { button } from "../components/speech.ts";
import { type Os, type Part, type System, systems } from "../start-page-systems.ts";
import { edtStep, formStep, platformStep, removal } from "./start-later.ts";
import { firstStep, secondStep, thirdStep } from "./start-steps.ts";

const DESCRIPTION: Record<Os, string> = {
  windows:
    "Шесть шагов на Windows 11 для тех, кто не знает 1С: запустить код, написать программу, поручить доработку ИИ.",
  mac: "Шесть шагов на Mac для тех, кто не знает 1С: запустить код, написать программу, поручить доработку ИИ.",
  debian:
    "Шесть шагов на Debian 12 для тех, кто не знает 1С: запустить код, написать программу, поручить доработку ИИ.",
};

interface Stop {
  id: Part;
  title: string;
  /** The heading of the step itself. */
  heading: string;
  icon: IconName;
  gives: string;
  installs: string;
  time: string;
  /** HTML: the name of a tool leads to the page of sources. */
  price: string;
  /** The step where the AI works. */
  ai?: true;
}

const source = (id: string, name: string): string => `<a href="sources.html#${id}">${name}</a>`;

/** What each system installs at the first and at the last step. */
const INSTALLS: Record<Os, readonly [first: string, edt: string]> = {
  windows: ["Git, OneScript", "EDT<small>учебная 1С не заявлена</small>"],
  mac: ["OneScript", "EDT, Rosetta<small>учебная 1С не заявлена</small>"],
  debian: ["Git, OneScript", "EDT<small>Debian и учебная 1С не заявлены</small>"],
};

const AI_TOOLS = `${source("gigachat", "GigaChat")} или ${source("claude", "Claude")}`;
const FREE = "бесплатно";
const QUARTER = "15\u00A0минут";
/** Step 4 was rewritten and nobody has finished it since: like step 5, it has no estimate. */
const NOT_MEASURED = "неизвестно";

type Row = Omit<Stop, "installs">;

const FIRST: Row = {
  id: "step-1",
  title: "1. Код 1С",
  heading: "1. Запустите код 1С",
  icon: "terminal",
  gives: "Рабочий код",
  time: QUARTER,
  price: FREE,
};

const SECOND: Row = {
  id: "step-2",
  title: "2. Язык",
  heading: "2. Сломайте правило, напишите программу",
  icon: "code",
  gives: "Своя программа",
  time: QUARTER,
  price: FREE,
};

const THIRD: Row = {
  id: "step-3",
  title: "3. Задача ИИ",
  heading: "3. Поручите правило ИИ",
  icon: "ai",
  gives: "ИИ дописал правило",
  time: "20-30\u00A0минут",
  price: "GigaChat: учеба бесплатно",
  ai: true,
};

const FOURTH: Row = {
  id: "step-4",
  title: "4. Настоящая 1С",
  heading: "4. Запустите 1С в Docker",
  icon: "box",
  gives: "Готовая база",
  time: NOT_MEASURED,
  price: "бесплатно, анкета",
};

const FIFTH: Row = {
  id: "step-5",
  title: "5. Форма",
  heading: "5. Проверьте форму",
  icon: "checks",
  gives: "Проверка правила",
  time: NOT_MEASURED,
  price: FREE,
};

const SIXTH: Row = {
  id: "step-6",
  title: "6. Напарник",
  heading: "6. Включите Напарника",
  icon: "ai",
  gives: "ИИ в EDT",
  time: NOT_MEASURED,
  price: `нужен ${source("naparnik", "1С:ИТС")}`,
  ai: true,
};

function stopsOf(os: Os): readonly Stop[] {
  const [first, edt] = INSTALLS[os];
  return [
    { ...FIRST, installs: first },
    { ...SECOND, installs: "VS\u00A0Code" },
    { ...THIRD, installs: AI_TOOLS },
    { ...FOURTH, installs: "Docker, учебная 1С" },
    { ...FIFTH, installs: "Ничего" },
    { ...SIXTH, installs: edt },
  ];
}

const wasRun = ({ walk }: System, part: Part): boolean => walk?.parts[part] !== undefined;

/** The name of a row is read on a phone; on a wide screen it stands once, left of the way. */
const cell = (name: string, html: string, kind = ""): string =>
  `<div${kind === "" ? "" : ` class="${kind}"`}><dt class="row-name">${name}</dt><dd>${html}</dd></div>`;

function checkCell({ walk }: System, { id }: Stop): string {
  if (walk === undefined) return "";
  const except = walk.parts[id];
  // The dashed way and its legend say it in words; a reader by voice hears it in the name of the step.
  if (except === undefined) return cell("Проверка", "—");
  const but = except === "" ? "" : `<small>${except}</small>`;
  return cell("Проверка", `${icon("check")}<span>Запускали${but}</span>`, "cell-checked");
}

function stopHtml(system: System, stop: Stop, first: boolean): string {
  const { id, title, gives, installs, time, price, ai } = stop;
  const unchecked = !wasRun(system, id);
  const silent = unchecked ? '<span class="hidden-text">: не запускали</span>' : "";
  return `<li${unchecked ? ' class="unchecked"' : ""}>
<h2><a href="#${id}"${first ? ' aria-current="step"' : ""}><span class="dot">${icon(stop.icon)}</span><span class="stage-name">${escapeHtml(title)}</span>${silent}</a></h2>
<dl>
${cell("Получится", escapeHtml(gives), ai === true ? "cell-made-by-ai" : "cell-onec")}
${cell("Ставим", installs)}
${cell("Время, цена", `${time}<small>${price}</small>`)}
${checkCell(system, stop)}
</dl>
</li>`;
}

function mapHtml(system: System): string {
  const rows = [
    "Получится",
    "Ставим",
    "Время, цена",
    ...(system.walk === undefined ? [] : ["Проверка"]),
  ];
  return `<p class="dash"><span role="img" aria-label="Пунктир"></span>не запускали</p>
<div class="process" id="way">
<div class="rows" aria-hidden="true">${rows.map((row) => `<span>${row}</span>`).join("")}</div>
<ol class="stages">
${stopsOf(system.os)
  .map((stop, index) => stopHtml(system, stop, index === 0))
  .join("\n")}
</ol>
</div>`;
}

/** One step is open; opening another closes it. A link to the id inside a closed step opens that step. */
function partHtml(
  { id, heading, name, body }: { id: Part; heading: string; name: IconName; body: string },
  { ran, open, next }: { ran: boolean; open: boolean; next?: number },
): string {
  const on =
    next === undefined
      ? ""
      : `<a class="button" href="#step-${String(next)}">Дальше: шаг&nbsp;${String(next)}${icon("right")}</a>`;
  const state = ran ? "" : '<span class="not-run">не запускали</span>';
  return `<details class="part" name="step"${open ? " open" : ""}><summary><h2><span class="dot">${icon(name)}</span>${heading}</h2>${state}</summary><div id="${id}">${body}<p class="return">${on}<a class="back" href="#way">${icon("up")}К шагам</a></p></div></details>`;
}

const EDT_LIMIT =
  '<p>Шаг дополнительный: без EDT, совместимой 1С и ИТС урок закончен на шаге 5.</p><p>EDT не называет учебную 1С из шага 4: <a href="https://dl03.1c.ru/content/DevelopmentTools/2026_2_0/requirements.html">нужна</a> 8.5.1 от 1302 или 8.3.27 от 2202. Напарник без доплаты <a href="https://1c.ru/news/info.jsp?id=35186">до 01.02.2027</a>.</p><p>Шаг не запускали: нужны вход и подписка 1С:ИТС.</p>';

function partsHtml(system: System): string {
  const bodies = [
    "<p>OneScript без платформы.</p>" + firstStep(system),
    "<p>Тест ловит ошибку, потом пишете свое.</p>" + secondStep(system),
    "<p>Новое правило: при самовывозе адрес не нужен.</p>" + thirdStep(system),
    platformStep(system),
    "<p>Исходный модуль без правок из шага 3. Самовывоза из шага 3 в готовой базе нет.</p>" +
      formStep(system),
    EDT_LIMIT + edtStep(system),
  ];
  const stops = stopsOf(system.os);
  const parts = stops.map((stop, index) =>
    partHtml(
      { id: stop.id, heading: stop.heading, name: stop.icon, body: bodies[index] ?? "" },
      {
        ran: wasRun(system, stop.id),
        open: index === 0,
        ...(index + 1 < stops.length ? { next: index + 2 } : {}),
      },
    ),
  );
  const last = partHtml(
    { id: "remove", heading: "Как удалить", name: "cross", body: removal(system) },
    { ran: wasRun(system, "remove"), open: false },
  );
  return [...parts, last].join("\n");
}

const NEEDS: Record<Os, string> = {
  windows: "Windows 11 x64",
  mac: "процессор Apple",
  debian: "Debian 12 x64",
};

const WARNING: Record<Os, string> = {
  windows:
    '<a href="https://support.microsoft.com/en-us/windows/smart-app-control-frequently-asked-questions-285ea03d-fa88-4d56-882e-6698afdb7003">Smart App Control</a> может заблокировать OneScript. Тогда возьмите Mac или Debian',
  mac: "Шаги 4-5: эмуляция замедляет первую сборку",
  debian: "Шаги 4-5: 1С в Docker; на Debian не запускали",
};

function pageOfSystem(system: System): GuidePage {
  const { os, name, output, walk } = system;
  const heading = `С нуля на ${name}: задача в 1С с ИИ`;
  const run = walk === undefined ? "" : `<p class="footnote">Проверено: ${walk.checked}</p>`;
  const main = `<div class="hero"><h1>С нуля: 1С с ИИ</h1>${osSwitch(os)}
<p class="lead">Нужно: ${NEEDS[os]}, опыт в коде и терминале. 1С знать не надо. Шаги 1-3: около часа. Команды выполняйте на компьютере, с телефона страницу удобно только читать.</p></div>
<p class="start-first"><a class="button" href="#step-1">Начать урок${icon("right")}</a></p>
${mapHtml(system)}
<p class="onec-warning">${icon("warning")}<span>${WARNING[os]}</span></p>
${run}
${partsHtml(system)}
${button("index.html", "К процессу")}
<script src="page-controls.js" defer></script>`;
  return { output, heading, description: DESCRIPTION[os], style: "styles/start.css", main };
}

export const startPages: readonly GuidePage[] = systems.map(pageOfSystem);
