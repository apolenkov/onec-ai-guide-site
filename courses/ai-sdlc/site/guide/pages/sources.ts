// The page of sources. Only this file holds its text. Other pages link to the ids of the tools and speed.
// The group holds what the pages of a team and of the infrastructure stand on; the example closes the page.

import type { GuidePage } from "../components/layout.ts";
import { type Source, source, sourceGroup, type ToolRow, toolTable } from "../components/lists.ts";
import { REFERENCE } from "../reference.ts";
import { aiTools } from "../stages.ts";
import { exampleLink, exampleTools } from "../tools.ts";

const HEADING = "Источники";

/** The slides of the survey among the people of a pilot. */
export const SURVEY_SLIDES =
  "https://filerepository.1c.ru/download-file/12_20_1%D0%A1%20%D0%9D%D0%B0%D0%BF%D0%B0%D1%80%D0%BD%D0%B8%D0%BA%20-%20%D0%BE%D0%BF%D1%8B%D1%82%20%D0%B1%D0%BE%D0%BB%D1%8C%D1%88%D0%BE%D0%B3%D0%BE%20%D0%BF%D0%B8%D0%BB%D0%BE%D1%82%D0%B0%20%D0%B2%20Magnit%20Tech.pdf?fileUuid=7a7b2236-b07f-4e19-99c4-bb9bf2d2fae4";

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
    title: "23\u00A0ч с ИИ, 156\u00A0ч вручную",
    text: "23\u00A0ч замер, 156\u00A0ч оценка одной компании, ассистент не назван. 12 задач, с кодом, по нашему подсчету, две. Без постановки и проверки. Замера всех инструментов вместе и по этапам не нашли.",
    links: [
      [
        "Таблица и методика, 13.10.2026",
        "https://cifp.ru/2026/10/13/ii-v-proektah-1s-uskorenie-v-6-8-raza-na-realnyh-zadachah/",
      ],
    ],
  },
  {
    id: "magnit",
    title: "Опрос о Напарнике",
    text: "Оценка участников: экономия в среднем 2\u00A0ч на разработчика за неделю. «0»: 13 из 44, наш подсчет, слайд 16. Замеры скорости команд нестабильны, слайд 15.",
    links: [["Слайды доклада, Магнит, 2025", SURVEY_SLIDES]],
  },
  {
    id: "quality",
    title: "Что умеет ИИ",
    text: "ТЗ Напарник читает только из TXT, MD или картинки. Сообщения коммитов фирма 1С обещает, описание версии нет. Раскладку обращений по темам показывает пример Сбера.",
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
    text: "На код есть стандарты фирмы. Порядок работы: только рекомендация.",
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
    text: "Копировать базу велит руководство. 25.12.2026 вернули копию и потеряли новые заказы.",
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
    text: "1С не обещает тестов от Напарника.",
    links: [
      ["BSL LS", "https://github.com/1c-syntax/bsl-language-server/releases"],
      ["YAxUnit", "https://github.com/bia-technologies/yaxunit/releases"],
      ["Vanessa Automation", "https://github.com/Pr-Mex/vanessa-automation/releases"],
      exampleLink(exampleTools.bsl),
      exampleLink(exampleTools.oneScript),
      exampleLink(exampleTools.unit),
      exampleLink(exampleTools.vanessa),
      ["Опыт разработчиков", "https://github.com/AntonChausov/WorkmateMethodologies"],
      ["Анализатор", "https://github.com/1c-syntax/bsl-language-server/blob/master/docs/index.md"],
    ],
  },
];

/** What the pages of a team and of the infrastructure stand on. */
const teamAndInfra: readonly Source[] = [
  {
    id: "adp",
    title: "ADP, платформа Астры",
    text: "Портал, GitFlic, задания ИИ-агентам. Обещана среда для кода по кнопке, но 1С не названа ни в ней, ни в шаблонах.",
    links: [
      ["Страница продукта", "https://astra.ru/software-services/pk/astra-dev-platform/"],
      [
        "Состав, 25.11.2026",
        "https://dist.1c.ru/news/obnovlyen-prays-list-na-produkty-astra-linux-ot-gruppy-astra23/",
      ],
      ["Языки OpenIDE", "https://docs.openide.ru/languages/"],
      ["OpenIDE по SSH", "https://docs.openide.ru/tools/remote-targets/"],
    ],
  },
  {
    id: "adp-needs",
    title: "Минимум и цена ADP",
    text: "Минимум без ваших данных. Зачем GPU и на сколько людей, не сказано; CPU считаем ядрами. Продавцы просят от 360\u00A0000\u00A0₽ за человека в год, прайса Астры не нашли.",
    links: [
      [
        "Описание системы",
        "https://astra.ru/upload/iblock/7e1/0qmetpwsas0374nqaikn1pvs4c7cqcp2/Obshchee-opisanie-sistemy.pdf",
      ],
      ["Лицензии, 04.12.2026", "https://astra.ru/local/ajax/download/docs/12/22400/"],
      ["Migsoft", "https://migsoft.ru/astra-linux/astra-dev-platform"],
      ["Softmagazin", "https://www.softmagazin.ru/pao-gruppa-astra/"],
    ],
  },
  {
    id: "gitflic",
    title: "GitFlic",
    text: "Раннер ставится и на машину с Windows. Своя установка есть бесплатная, людей без ограничения.",
    links: [
      ["Типы агентов", "https://docs.gitflic.ru/latest/setup/runner/agent_types/"],
      ["Требования сервера", "https://docs.gitflic.ru/latest/setup/gitflic_app/min_req/"],
      ["Требования раннера", "https://docs.gitflic.ru/latest/setup/runner/min_req/"],
      ["Тарифы", "https://gitflic.ru/price"],
    ],
  },
  {
    id: "termidesk",
    title: "Termidesk",
    text: "Удаленный рабочий стол, приложение или физический компьютер. Для пробы 4 подключения на 90 дней. Цена продавца 10\u00A0120\u00A0₽ в год дана для старой редакции VDI.",
    links: [
      [
        "Termidesk VDI",
        "https://astra.ru/software-services/application-software-astra-group/termidesk/",
      ],
      [
        "Узлы",
        "https://astra.ru/upload/iblock/001/jcwh5x11pqr8zj7cmzjax2zsih1xzh5g/Termidesk-4-Termidesk-Terminal-_-VDI-v1.3.pdf",
      ],
      ["Редакции", "https://docs.termidesk.ru/ru-termidesk-doc/v7.0/features/diff-license.html"],
      ["Цена у продавца", "https://infars.ru/software/product/termidesk/"],
    ],
  },
  {
    id: "onec-needs",
    title: "Требования и цены 1С",
    text: "EDT для самых больших конфигураций: от 16\u00A0ГБ. Цены 2026 года, электронная поставка.",
    links: [
      ["EDT", "https://dl03.1c.ru/content/DevelopmentTools/2026_2_0/requirements.html"],
      [
        "Платформа",
        "https://v8.1c.ru/tekhnologii/systemnye-trebovaniya-1s-predpriyatiya-8/apparatnye-trebovaniya/",
      ],
      ["Письмо №33865", "https://1c.ru/news/info.jsp?id=33865"],
      ["Доступ к EDT", "https://edt.1c.ru/docs/new/versiya-2021-1/"],
    ],
  },
  {
    id: "infra-count",
    title: "Как считали ресурсы",
    text: "Стол: Windows 4, EDT 10, Конфигуратор 8, тест 4\u00A0ГБ и запас. Сборка: 20 человек, по две в день, по полчаса. Два виртуальных ядра на одно физическое, диски вдвое, один сервер запасной. 1С для пробы: 5 мест и сервер МИНИ; для команды: 25 мест и сервер x86-64. Termidesk: шесть ролей по два узла и два под базу.",
    links: [
      ["Требования EDT", "https://dl03.1c.ru/content/DevelopmentTools/2026_2_0/requirements.html"],
    ],
  },
  {
    id: "gigacode",
    title: "GigaCode",
    text: "Есть для VS Code и JetBrains, EDT среди сред не названа.",
    links: [["Установка", "https://gitverse.ru/features/gigacode/install/"]],
  },
  {
    id: "gigachat-own",
    title: "GigaChat у себя",
    text: "ГигаЧат Бизнес ставят и на серверы заказчика: данные остаются в контуре.",
    links: [["Варианты поставки, ПАК", "https://gigaenterprise.ai/"]],
  },
  {
    id: "qwen",
    title: "Qwen в МТС",
    text: "Ревью веток задачей GitLab CI, модель внутри контура. Код попадает в Git через gitsync. Замечания слияние пока не останавливают.",
    links: [["Статья МТС, 07.12.2026", "https://habr.com/ru/companies/ru_mts/articles/1115944/"]],
  },
  {
    id: "gitsync",
    title: "gitsync",
    text: "26.12.2026 перенесли в Git шесть версий от двух авторов. Для 3.9.2 нужен OneScript 2.2.1 отдельно от учебного 2.2.0.",
    links: [
      ["3.9.2", "https://github.com/oscript-library/gitsync/releases/tag/v3.9.2"],
      [
        "Требование",
        "https://github.com/oscript-library/gitsync/blob/v3.9.2/src/core/%D0%9C%D0%BE%D0%B4%D1%83%D0%BB%D0%B8/%D0%9F%D0%B0%D1%80%D0%B0%D0%BC%D0%B5%D1%82%D1%80%D1%8B%D0%A1%D0%B8%D1%81%D1%82%D0%B5%D0%BC%D1%8B.os",
      ],
      ["OneScript 2.2.1", "https://oscript.io/api/archive/latest"],
      exampleLink(exampleTools.sync),
    ],
  },
];

/** What a beginner reads next: the example on GitHub, made by the same standard as the pages.
 * The id stays: readers have saved the place `#onec-course`. */
const example: Source = {
  id: "onec-course",
  title: "Пример на GitHub",
  text: "Телефон в заказе: история и проверки.",
  links: [["Репозиторий", REFERENCE]],
};

export const sources: GuidePage = {
  output: "sources.html",
  heading: HEADING,
  description: "Откуда каждая цифра и правило, какой ИИ доступен в России и когда это проверено.",
  main: [
    `<h1>${HEADING}</h1>`,
    '<p class="footnote">Проверено 23-24.12.2026, пример 25-26.12.2026. Ответы ИИ на этапах сочинили мы.</p>',
    toolTable(COLUMNS, tools),
    '<p class="footnote">Claude Code в России недоступен, поэтому на этапах показаны 1С:Напарник и GigaChat. Установка для тех, у кого он есть.</p>',
    `<div class="source-list">${list.map(source).join("")}</div>`,
    sourceGroup("team-and-infra", "Инфраструктура и команда", teamAndInfra),
    source(example),
  ].join("\n"),
};
