// The process with the AI: the same seven stages, and how much time the tool saves a team.

import { AI } from "../../build-config.ts";
import { escapeHtml } from "../../html-text.ts";
import { processHtml, switcher } from "../components/diagrams/process.ts";
import { teamWays, timeline, type Way, ways } from "../components/diagrams/ways.ts";
import { icon, type IconName } from "../components/icons.ts";
import type { GuidePage } from "../components/layout.ts";
import { button, note } from "../components/speech.ts";
import { aiWalk, toTools, triedHtml } from "../components/walk.ts";
import { REFERENCE } from "../reference.ts";
import { aiTools } from "../stages.ts";
import { SURVEY_SLIDES } from "./sources.ts";
import { stageViews } from "./stages/views.ts";

const HEADING = "Процесс с ИИ";
/** 20 developers with 2 hours each are one week of 40 hours: one figure of 20 is filled. */
const TEAM = 20;

const toolLink = ({ id, name }: { id: string; name: string }): string =>
  `<a href="sources.html#${id}">${escapeHtml(name)}</a>`;

const figures = Array.from(
  { length: TEAM },
  (_value, index) => `<span${index === TEAM - 1 ? ' class="saved"' : ""}>${icon("figure")}</span>`,
).join("");

const rows: readonly Way[] = [
  {
    ...teamWays.storage,
    adds: [
      { icon: "tree", name: '<a href="index.html#tools">Копия в Git</a>', note: "сначала она" },
      {
        icon: "ai",
        name: "ИИ в\u00A0VS\u00A0Code",
        note: '<a href="sources.html#gigacode">GigaCode</a> читает копию; с\u00A01С не проверяли',
        ai: true,
      },
    ],
    fresh: "ИИ объясняет код",
  },
  {
    ...teamWays.designerGit,
    adds: [
      {
        icon: "ai",
        name: "ИИ на ревью",
        note: '<a href="https://habr.com/ru/companies/ru_mts/articles/1115944/">МТС: своя модель Qwen</a>',
        ai: true,
      },
    ],
    fresh: "ИИ пишет замечания к ветке",
  },
  {
    ...teamWays.edtGit,
    adds: [
      {
        icon: "ai",
        name: `<a href="sources.html#${aiTools.naparnik.id}">${aiTools.naparnik.name}</a>`,
        ai: true,
      },
    ],
    fresh: "ИИ пишет черновик в отдельной ветке",
  },
];

const month = timeline([
  {
    title: "День 1",
    actions: [
      { who: "Руководитель", does: "разрешает передачу кода", decides: true },
      { who: "Администратор", does: "готовит копию базы без обменов" },
      { who: "Тимлид", does: "записывает сроки, возвраты; не дает ИИ боевую базу" },
    ],
  },
  {
    title: "Неделя 1",
    actions: [
      { who: "DevOps", does: "включает проверки кода" },
      { who: "Два добровольца", does: "только спрашивают ИИ" },
    ],
  },
  {
    title: "Месяц",
    actions: [
      { who: "Разработчики", does: "делают с ИИ 5-10 мелких задач" },
      {
        who: "Руководитель",
        does: "сравнивает с записью дня\u00A01, решает: дальше или выключить",
        decides: true,
      },
    ],
  },
]);

type Line = readonly [sign: IconName, text: string];

const readySkills: readonly (readonly [name: string, href: string, lines: readonly Line[]])[] = [
  [
    "cc-1c-skills",
    "https://github.com/Nikolay-Shirokov/cc-1c-skills",
    [
      ["code", "Навыки для форм, метаданных, Конфигуратора"],
      ["check", "Открытая лицензия MIT"],
      ["check", "Без платных серверов"],
    ],
  ],
  [
    "ai_rules_1c",
    "https://github.com/comol/ai_rules_1c",
    [
      ["ai", "Правила и роли, режим для DeepSeek, GLM, Qwen"],
      [
        "warning",
        'Полный текст 14 правил и проверки платные: <a href="https://vibecoding1c.ru/mcp_server">7000\u00A0₽, компании 8500\u00A0₽</a>',
      ],
      ["cross", "Файла лицензии нет"],
      ["warning", "Плагин сам ставит правила в проект"],
      ["warning", "Сервер 1c-data-mcp просит базу без пароля: рабочую не подключать"],
      ["check", "Пять приемов взяли в «Стандарт»: четыре проверили, один по методике 1С"],
    ],
  ],
];

const lineHtml = ([sign, text]: Line): string => `<li>${icon(sign)}<span>${text}</span></li>`;
const skills = readySkills
  .map(
    ([name, href, lines]) =>
      `<li><h3><a href="${href}">${name}</a></h3><ul>${lines.map(lineHtml).join("")}</ul></li>`,
  )
  .join("");

const tools = `<section class="part tools-part" id="tools"><h2>Инструменты: подключить ИИ, не ломая работу</h2>${ways(rows, "ai")}</section>
<p class="onec-warning">${icon("warning")}<span>Облачный ИИ получает код, Напарник — и формы. <a href="https://code.1c.ai/user_agreement/">Соглашение</a> разрешает 1С обучать на них ИИ. Сначала согласие владельца кода</span></p>
${note('Напарник в\u00A0EDT при 1С:ИТС: <a href="https://1c.ru/news/info.jsp?id=35186">доплаты нет до 01.02.2027</a>. Без EDT платный API, бета. <a href="price.html">Все цены</a>. <a href="https://its.1c.ru/db/content/edtdoc/src/topics/t000219.html">Переход к EDT по частям</a>')}
<section class="part"><h2>Как начать</h2>${month}</section>
<section class="part"><h2>Готовые навыки 1С для ИИ-агента</h2><ul class="skills">${skills}</ul>${note("Проба ai_rules_1c, 23.12.2026: одна задача без серверов и 1С. ИИ прочитал код и поставил с правилами 95 и\u00A096 из 100, без них 91 и\u00A092. cc-1c-skills не запускали. Начните с копии проекта")}</section>`;

const main = `<div class="hero"><h1>Процесс 1С вместе с&nbsp;ИИ</h1>
${switcher(true)}
<p class="lead"><span class="lead-ai">${toolLink(aiTools.naparnik)} и ${toolLink(aiTools.gigachat)} делают</span>, <span class="lead-person">человек решает</span></p></div>
${processHtml(true)}
${toTools}
${triedHtml({
  ran: "Qwen добавил телефон по трем предложениям, тест поймал в ответе чужое имя функции, 25.12.2026",
  not: "1С:Напарник и GigaChat с 1С. Этапы ниже по документации",
})}
<p class="tried">Вся работа ИИ: <a href="${REFERENCE}/blob/main/docs/ai.md">пример на GitHub</a></p>
${aiWalk(stageViews)}
<section class="speed" aria-labelledby="speed"><h2 id="speed">По оценке участников, ${String(TEAM)}&nbsp;разработчиков сэкономят <b>около 40&nbsp;часов в&nbsp;неделю</b>: это неделя одного человека</h2>
<p class="survey"><a href="${SURVEY_SLIDES}">Опрос, Магнит, 2025</a>: 13 из 44 экономии не увидели</p>
<div class="people" role="img" aria-label="Закрашен 1 человек из ${String(TEAM)}">${figures}</div>
<div class="facts"><p>Наш расчет: ${String(TEAM)}&nbsp;×&nbsp;2&nbsp;ч, неделя 40&nbsp;ч</p>
<p class="open">Быстрее ли команда сдает работу, не доказано.</p></div></section>
${tools}
${button("infra.html", "Инфраструктура")}
<script src="page-controls.js" defer></script>`;

export const ai: GuidePage = {
  output: AI,
  heading: HEADING,
  description:
    "Те же семь этапов с 1С:Напарником и GigaChat: что делает ИИ, что решает человек и сколько времени это экономит.",
  style: "styles/sections.css",
  main,
};
