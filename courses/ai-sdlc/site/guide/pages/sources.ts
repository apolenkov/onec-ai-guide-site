// The page of sources. Only this file holds its text. Other pages link to the ids of the tools, std709 and speed.

import type { GuidePage } from "../components/layout.ts";
import { type Source, source, type ToolRow, toolTable } from "../components/lists.ts";
import { aiTools } from "../stages.ts";

const HEADING = "Источники";

const COLUMNS = ["Инструмент", "Из России", "Цена", "Куда уходят данные"];

const tools: readonly ToolRow[] = [
  {
    ...aiTools.naparnik,
    cells: [
      ["Да, с аккаунтом 1С:ИТС", ["Руководство", "https://code.1c.ai/support/"]],
      [
        "Без доплаты до 01.02.2027, дальше не объявлено. API от 2 000 ₽ в месяц, бета",
        ["Письмо фирмы, 25.11.2026", "https://1c.ru/news/info.jsp?id=35186"],
      ],
      [
        "На серверы «1С» в России. Сайт обещает не учить модели на коде без согласия, соглашение это разрешает",
        ["Серверы", "https://v8.1c.ru/its/services/1s-naparnik/"],
        ["Обещание", "https://code.1c.ai/"],
        ["Соглашение", "https://code.1c.ai/user_agreement/"],
      ],
    ],
  },
  {
    ...aiTools.gigachat,
    cells: [
      [
        "Да, через облако cloud.ru. Чат Сбера только для некоммерческих целей",
        ["Соглашение чата", "https://developers.sber.ru/docs/ru/policies/gigachat/agreement"],
      ],
      [
        "По расходу. GigaChat-4-708B бесплатно, пробная версия",
        ["Цены", "https://cloud.ru/docs/foundation-models/ug/topics/pricing"],
        ["Модели", "https://cloud.ru/docs/foundation-models/ug/topics/overview__available__models"],
      ],
      [
        "В cloud.ru. Запросы к своим моделям там не хранят; своя ли GigaChat, не проверяли",
        [
          "Условия",
          "https://cloud.ru/documents/contracts/terms-of-service/evolution/foundation-models/description-foundation-models",
        ],
      ],
    ],
  },
  {
    id: "claude",
    name: "Claude Code",
    cells: [
      [
        "Нет в списке стран",
        ["Список Anthropic", "https://www.anthropic.com/legal/supported-regions"],
      ],
      ["Подписка от 20 $", ["Тарифы", "https://claude.com/pricing"]],
      ["В Anthropic. Условия не проверяли"],
    ],
  },
];

const list: readonly Source[] = [
  {
    id: "speed",
    title: "×6,8 и до ×2: оценки",
    text: "12 задач внедрения одной компании: 22,85 ч с ИИ по замеру, 155,75 ч вручную по мнению экспертов. Постановку и проверку не считали. Срок до двух раз короче: тоже оценка. По этапам ускорение не измеряли.",
    links: [
      [
        "Таблица и методика, 13.10.2026",
        "https://cifp.ru/2026/10/13/ii-v-proektah-1s-uskorenie-v-6-8-raza-na-realnyh-zadachah/",
      ],
    ],
  },
  {
    id: "quality",
    title: "31 из 35: качество",
    text: "Учебные задачи, Напарник 1.0.7 в EDT, один прогон в сентябре. Через API в декабре 26 из 35: каналы разные, сравнивать нельзя.",
    links: [
      ["Прогон в EDT, 21.09.2026", "https://infostart.ru/1c/articles/2794367/"],
      ["Прогон через API, 02.12.2026", "https://infostart.ru/1c/articles/2862553/"],
    ],
  },
  {
    id: "std709",
    title: "Порядок разработки 1С",
    text: "Рекомендация фирмы, не обязательный стандарт. Единого документа от заявки до поддержки не нашли, роли на этапах расставили мы.",
    links: [
      [
        "Разветвленная разработка, #std709",
        "https://its.1c.ru/db/content/v8std/src/200/100/i8100709.htm",
      ],
    ],
  },
  {
    id: "backup",
    title: "Копия перед обновлением",
    text: "Копировать базу велит руководство. Что после возврата копии новые документы исчезнут, вывели мы.",
    links: [
      [
        "Руководство администратора, 6.9",
        "https://1c-dn.com/library/tutorials/1c_enterprise_administrator_guide_file_mode_8_3_27/",
      ],
      [
        "Файлы поставки и обновления",
        "https://its.1c.ru/db/content/metod8dev/src/developers/platform/metod/confsupport/i8102294.htm",
      ],
    ],
  },
  {
    id: "checks",
    title: "Проверки без ИИ",
    text: "Бесплатные проекты сообщества, работают на своем компьютере. Писать тесты фирма «1С» для Напарника не обещает: это чужой опыт.",
    links: [
      ["BSL Language Server", "https://github.com/1c-syntax/bsl-language-server/releases"],
      ["YAxUnit", "https://github.com/bia-technologies/yaxunit/releases"],
      ["Vanessa Automation", "https://github.com/Pr-Mex/vanessa-automation/releases"],
      ["Опыт с Напарником", "https://github.com/AntonChausov/WorkmateMethodologies"],
    ],
  },
];

export const sources: GuidePage = {
  output: "sources.html",
  heading: HEADING,
  description: "Откуда каждая цифра и правило, какой ИИ доступен в России и когда это проверено.",
  main: [
    `<h1>${HEADING}</h1>`,
    '<p class="footnote">Проверено 23.12.2026. Ответы ИИ на этапах сочинили мы по учебному примеру.</p>',
    toolTable(COLUMNS, tools),
    '<p class="footnote">России нет в списке стран Anthropic, поэтому на этапах стоит 1С:Напарник. Установка на Mac показана с Claude Code: она для тех, кому он доступен.</p>',
    ...list.map(source),
  ].join("\n"),
};
