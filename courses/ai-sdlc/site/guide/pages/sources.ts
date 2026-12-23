// The page of sources. Only this file holds its text. Other pages link to the ids of the tools, std709 and speed.

import type { GuidePage } from "../components/layout.ts";
import { type Source, source, type ToolRow, toolTable } from "../components/lists.ts";
import { aiTools } from "../stages.ts";

const HEADING = "Источники";

const COLUMNS = ["Инструмент", "Из России", "Цена", "Куда уходят данные"];

const LETTER = ["Письмо №35186, 25.11.2026", "https://1c.ru/news/info.jsp?id=35186"] as const;
const MODELS = "https://cloud.ru/docs/foundation-models/ug/topics/overview__available__models";

const tools: readonly ToolRow[] = [
  {
    ...aiTools.naparnik,
    about: "помощник фирмы 1С в EDT, как Copilot",
    cells: [
      ["Да, с аккаунтом 1С:ИТС (подписка на поддержку)", LETTER],
      [
        "Без доплаты до 01.02.2027, дальше не объявлено. API от 2\u00A0000\u00A0₽ в месяц за пользователя, бета",
        LETTER,
      ],
      [
        "На серверы 1С в России. Сайт обещает не учить модели на вашем коде без согласия, а соглашение дает фирме право учить на нем модели",
        ["Серверы", "https://v8.1c.ru/its/services/1s-naparnik/"],
        ["Обещание", "https://code.1c.ai/"],
        ["Соглашение", "https://code.1c.ai/user_agreement/"],
      ],
    ],
  },
  {
    ...aiTools.gigachat,
    about: "модель Сбера",
    cells: [
      [
        "Да, через облако cloud.ru. Чат Сбера только для некоммерческих целей",
        ["Соглашение чата", "https://developers.sber.ru/docs/ru/policies/gigachat/agreement"],
      ],
      [
        "По расходу или подписка от 2\u00A0400\u00A0₽ в месяц (входит ли GigaChat, не проверяли). GigaChat-4-708B бесплатно, пробная версия",
        ["Цены", "https://cloud.ru/docs/foundation-models/ug/topics/pricing"],
        ["Модели", MODELS],
      ],
      [
        "В cloud.ru. GigaChat там внутренняя модель, запросы не хранят",
        ["Модели", MODELS],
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
    about: "помощник Anthropic в терминале",
    cells: [
      [
        "Нет в списке стран",
        ["Список Anthropic", "https://www.anthropic.com/legal/supported-regions"],
      ],
      [
        "Pro: 20\u00A0$ в месяц, 17\u00A0$ при оплате за год",
        ["Тарифы", "https://claude.com/pricing"],
      ],
      ["В Anthropic. Условия не проверяли"],
    ],
  },
];

const list: readonly Source[] = [
  {
    id: "speed",
    title: "×6,8 и до ×2: оценки",
    text: "×6,8: одна компания, 12 задач внедрения, с кодом из них две. Часы с ИИ замерены, ручные оценили эксперты. До ×2: ее же оценка срока всего проекта, не замер. По этапам ускорение не измеряли.",
    links: [
      [
        "Таблица и методика, 13.10.2026",
        "https://cifp.ru/2026/10/13/ii-v-proektah-1s-uskorenie-v-6-8-raza-na-realnyh-zadachah/",
      ],
    ],
  },
  {
    id: "quality",
    title: "Что умеет ИИ",
    text: "ТЗ Напарник читает только из TXT, MD или картинки. Описание версии по истории Git фирма 1С прямо не обещает. Раскладку обращений по темам показывает пример Сбера.",
    links: [
      ["Руководство, п. 14", "https://code.1c.ai/support/"],
      ["Возможности", "https://code.1c.ai/"],
      [
        "Пример Сбера",
        "https://developers.sber.ru/docs/ru/gigachat/prompts-hub/nlp/classification",
      ],
    ],
  },
  {
    id: "std709",
    title: "Есть ли стандарт в 1С",
    text: "На код есть стандарты фирмы. Порядок работы: рекомендация, не обязательный стандарт.",
    links: [
      [
        "Разветвленная разработка, #std709",
        "https://its.1c.ru/db/content/v8std/src/200/100/i8100709.htm",
      ],
      ["Стандарты кода, v8std", "https://its.1c.ru/db/v8std"],
      ["Хранилище и Git", "https://its.1c.ru/db/content/edtdoc/src/topics/t000219.html"],
    ],
  },
  {
    id: "backup",
    title: "Копия перед обновлением",
    text: "Копировать базу велит руководство. Документы, введенные после копии, при возврате пропадут: это наш вывод.",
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
    text: "Бесплатные проекты сообщества, работают локально. Фирма 1С не обещает, что Напарник пишет тесты: так его применяют сторонние разработчики.",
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
    '<p class="footnote">Claude Code в России недоступен, поэтому на этапах 1С:Напарник и GigaChat. Установка с ним для тех, у кого он есть.</p>',
    ...list.map(source),
  ].join("\n"),
};
