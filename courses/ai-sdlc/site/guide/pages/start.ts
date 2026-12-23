// The installation from nothing on three systems: one view, a page for each system, a map of six steps and one step open.
// Only the files pages/start*.ts hold the texts; the commands come from start-page-systems.ts and start-page-run.ts.

import { escapeHtml } from "../../html-text.ts";
import { icon, type IconName } from "../components/icons.ts";
import type { GuidePage } from "../components/layout.ts";
import { osSwitch } from "../components/os-switch.ts";
import { button } from "../components/speech.ts";
import { type Os, type System, systems } from "../start-page-systems.ts";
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
  id: string;
  title: string;
  /** The heading of the step itself. */
  heading: string;
  icon: IconName;
  gives: string;
  installs: string;
  time: string;
  /** HTML: the name of a tool leads to the page of sources. */
  price: string;
  /** What of the step was not run on the Mac though its commands were; a step without it was not run at all. */
  except?: string;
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
const HOUR = "≈\u00A0час";

type Row = Omit<Stop, "installs">;

const FIRST: Row = {
  id: "step-1",
  title: "1. Код 1С",
  heading: "1. Запустите код 1С без 1С",
  icon: "terminal",
  gives: "Код 1С работает",
  time: QUARTER,
  price: FREE,
  except: "",
};

const SECOND: Row = {
  id: "step-2",
  title: "2. Язык",
  heading: "2. Сломайте правило, напишите программу",
  icon: "code",
  gives: "Своя программа",
  time: QUARTER,
  price: FREE,
  except: "кроме VS\u00A0Code",
};

const THIRD: Row = {
  id: "step-3",
  title: "3. Задача ИИ",
  heading: "3. Поручите правило ИИ",
  icon: "ai",
  gives: "ИИ дописал правило",
  time: "20-30\u00A0минут",
  price: "GigaChat: учеба бесплатно",
  except: "кроме диалога",
  ai: true,
};

const FOURTH: Row = {
  id: "step-4",
  title: "4. Настоящая 1С",
  heading: "4. Поставьте настоящую 1С",
  icon: "box",
  gives: "1С с базой",
  time: HOUR,
  price: "бесплатно, анкета",
};

const FIFTH: Row = {
  id: "step-5",
  title: "5. Форма",
  heading: "5. Повторите правило в форме",
  icon: "checks",
  gives: "Правило в форме",
  time: HOUR,
  price: FREE,
};

const SIXTH: Row = {
  id: "step-6",
  title: "6. Напарник",
  heading: "6. Включите Напарника в EDT",
  icon: "ai",
  gives: "ИИ в среде 1С",
  time: "не оценивали",
  price: `нужен ${source("naparnik", "1С:ИТС")}`,
  ai: true,
};

function stopsOf(os: Os): readonly Stop[] {
  const [first, edt] = INSTALLS[os];
  return [
    { ...FIRST, installs: first },
    { ...SECOND, installs: "VS\u00A0Code" },
    { ...THIRD, installs: AI_TOOLS },
    { ...FOURTH, installs: "Учебная 1С" },
    { ...FIFTH, installs: "Ничего" },
    { ...SIXTH, installs: edt },
  ];
}

const wasRun = (system: System, { except }: Stop): boolean => system.ran && except !== undefined;

/** The name of a row is read on a phone; on a wide screen it stands once, left of the way. */
const cell = (name: string, html: string, kind = ""): string =>
  `<div${kind === "" ? "" : ` class="${kind}"`}><dt class="row-name">${name}</dt><dd>${html}</dd></div>`;

function checkCell(system: System, stop: Stop): string {
  if (!system.ran) return "";
  // The dashed way and its legend say it in words; a reader by voice hears it in the name of the step.
  if (stop.except === undefined) return cell("Проверка", "—");
  const except = stop.except === "" ? "" : `<small>${stop.except}</small>`;
  return cell("Проверка", `${icon("check")}<span>Запускали${except}</span>`, "cell-checked");
}

function stopHtml(system: System, stop: Stop, first: boolean): string {
  const { id, title, gives, installs, time, price, ai } = stop;
  const unchecked = !wasRun(system, stop);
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
  const rows = ["Получится", "Ставим", "Время, цена", ...(system.ran ? ["Проверка"] : [])];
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
  { id, heading, name, body }: { id: string; heading: string; name: IconName; body: string },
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
  '<p>EDT не называет учебную 1С из шага 4: <a href="https://dl03.1c.ru/content/DevelopmentTools/2026_2_0/requirements.html">нужна</a> 8.5.1 от 1302 или 8.3.27 от 2202. Напарник без доплаты <a href="https://1c.ru/news/info.jsp?id=35186">до 01.02.2027</a>.</p>';

function partsHtml(system: System): string {
  const bodies = [
    "<p>OneScript: Node.js для 1С.</p>" + firstStep(system),
    "<p>Тест ловит ошибку, потом пишете свое.</p>" + secondStep(system),
    "<p>Новое правило: при самовывозе адрес не нужен.</p>" + thirdStep(system),
    platformStep(system),
    "<p>Тот же модуль в настоящей 1С.</p>" + formStep(system),
    EDT_LIMIT + edtStep(system),
  ];
  const stops = stopsOf(system.os);
  const parts = stops.map((stop, index) =>
    partHtml(
      { id: stop.id, heading: stop.heading, name: stop.icon, body: bodies[index] ?? "" },
      {
        ran: wasRun(system, stop),
        open: index === 0,
        ...(index + 1 < stops.length ? { next: index + 2 } : {}),
      },
    ),
  );
  const last = partHtml(
    { id: "remove", heading: "Как удалить", name: "cross", body: removal(system) },
    { ran: false, open: false },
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
  mac: 'Шаги 4-5: 1С заявлена <a href="https://dl04.1c.ru/content/Platform/8_5_4_2072/1cv8upd_8_5_4_2072.htm">до macOS&nbsp;26</a>',
  debian:
    'Берите Debian 12: Debian 13 и ARM 1С <a href="https://v8.1c.ru/tekhnologii/systemnye-trebovaniya-1s-predpriyatiya-8/operatsionnye-sistemy/">не называет</a>',
};

function pageOfSystem(system: System): GuidePage {
  const { os, name, output, ran } = system;
  const heading = `С нуля на ${name}: задача в 1С с ИИ`;
  const run = ran ? '<p class="footnote">Проверено: macOS 27, 23.12.2026</p>' : "";
  const main = `<div class="hero"><h1>${heading}</h1>${osSwitch(os)}
<p class="lead">Нужно: ${NEEDS[os]}, уметь программировать и работать в терминале, 1С знать не надо. Шаги 1-5: около 3&nbsp;часов</p></div>
<p class="start-first"><a class="button" href="#step-1">Начать шаг&nbsp;1${icon("right")}</a></p>
${mapHtml(system)}
<p class="onec-warning">${icon("warning")}<span>${WARNING[os]}</span></p>
${run}
${partsHtml(system)}
${button("index.html", "К процессу")}
<script src="page-controls.js" defer></script>`;
  return { output, heading, description: DESCRIPTION[os], style: "styles/start.css", main };
}

export const startPages: readonly GuidePage[] = systems.map(pageOfSystem);
