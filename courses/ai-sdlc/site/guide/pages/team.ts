// The page of a team that writes in 1C already: find your way of work, add the AI, go through the first month.

import { timeline, type Way, ways } from "../components/diagrams/ways.ts";
import { icon, type IconName } from "../components/icons.ts";
import type { GuidePage } from "../components/layout.ts";
import { button, note } from "../components/speech.ts";
import { aiTools } from "../stages.ts";

const HEADING = "Подключить ИИ, не ломая работу";

const rows: readonly Way[] = [
  {
    icon: "box",
    now: "Конфигуратор и хранилище",
    adds: [
      {
        icon: "tree",
        name: '<a href="sources.html#gitsync">gitsync</a>',
        note: "копия хранилища в Git",
      },
      {
        icon: "ai",
        name: "ИИ в\u00A0VS\u00A0Code",
        note: '<a href="sources.html#gigacode">GigaCode</a> читает копию; с\u00A01С не проверяли',
        ai: true,
      },
    ],
    fresh: "ИИ объясняет код",
    same: "захваты, выпуск",
  },
  {
    icon: "code",
    now: "Конфигуратор и\u00A0Git",
    adds: [
      { icon: "checks", name: "BSL\u00A0LS", note: "проверяет каждую ветку" },
      {
        icon: "ai",
        name: "ИИ на ревью",
        note: '<a href="https://habr.com/ru/companies/ru_mts/articles/1115944/">МТС: своя модель Qwen</a>',
        ai: true,
      },
    ],
    fresh: "ИИ пишет замечания к ветке",
    same: "слияния проверяют в базе",
  },
  {
    icon: "tree",
    now: "Среда разработки 1С EDT и\u00A0Git",
    adds: [
      {
        icon: "ai",
        name: `<a href="sources.html#${aiTools.naparnik.id}">${aiTools.naparnik.name}</a>`,
        ai: true,
      },
    ],
    fresh: "ИИ пишет черновик в отдельной ветке",
    same: "код принимает человек",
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

const main = `<div class="hero"><h1>${HEADING}</h1><p class="lead">Найдите свою строку</p></div>
${ways(rows)}
<p class="onec-warning">${icon("warning")}<span>Облачный ИИ получает код, Напарник — и формы. <a href="https://code.1c.ai/user_agreement/">Соглашение</a> разрешает 1С обучать на них ИИ. Сначала согласие владельца кода</span></p>
${note('Напарник в\u00A0EDT при 1С:ИТС: <a href="https://1c.ru/news/info.jsp?id=35186">доплаты нет до 01.02.2027</a>. Без EDT платный API, бета. <a href="price.html">Все цены</a>. <a href="https://its.1c.ru/db/content/edtdoc/src/topics/t000219.html">Переход к EDT по частям</a>')}
<section class="part"><h2>Как начать</h2>${month}</section>
<section class="part"><h2>Готовые навыки 1С для ИИ-агента</h2><ul class="skills">${skills}</ul>${note("Проба ai_rules_1c, 23.12.2026: одна задача без серверов и 1С. ИИ прочитал код и поставил с правилами 95 и\u00A096 из 100, без них 91 и\u00A092. cc-1c-skills не запускали. Начните с копии проекта")}</section>
${button("infra.html", "Удаленный стол, ADP")}`;

export const team: GuidePage = {
  output: "team.html",
  heading: HEADING,
  description: "Команде 1С: что подключить к своему порядку работы, что изменится и с чего начать.",
  style: "styles/sections.css",
  main,
};
