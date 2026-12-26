// Prices and payback: what each way to the AI costs a team and how many hours a week return the money.
// The sums are counted in economy.ts; every price here has its page and the day it was read.

import { AI } from "../../build-config.ts";
import { resources } from "../components/diagrams/net.ts";
import { payback } from "../components/diagrams/payback.ts";
import { icon } from "../components/icons.ts";
import type { GuidePage } from "../components/layout.ts";
import { toolTable } from "../components/lists.ts";
import { button, note } from "../components/speech.ts";
import {
  adpTeam,
  adpTrial,
  type Cost,
  HOUR,
  hoursToReturn,
  money,
  naparnik,
  ownModel,
  ownModelTrial,
  type Range,
  saved,
  span,
  sumOf,
  SURVEY_HOURS,
  TEAM,
  TRIAL,
  yearCost,
  yearsToReturn,
} from "../economy.ts";
import { exampleLink, exampleTools } from "../tools.ts";

const NAME = "Цены и окупаемость";
/** The tools of the process with the AI, where the prices are opened from. */
const TOOLS = `${AI}#tools`;
const NAPARNIK = "1С:Напарник";
const OWN = "Своя модель";
const ADP = "Серверы и ADP";
const COUNTED = "наш расчет, без поддержки";
const LEARNING = "наш расчет, с часами учебы";
const WORK = "наш расчет, с часами настройки и учебы";

const both = <T>([low, high]: Range<T>, count: (value: T) => number): Range<number> => [
  count(low),
  count(high),
];
const costOf = (costs: Range<Cost>, people: number): Range<number> =>
  both(costs, (cost) => yearCost(cost, people));
const hoursOf = (sums: Range<number>, people: number): Range<number> =>
  both(sums, (sum) => hoursToReturn(sum, people));

/** The cost of a year, the hours that return it and what is in the sum. */
function cell(costs: Range<Cost>, people: number, from: string): readonly [string, string] {
  const sums = costOf(costs, people);
  return [`${money(sums)}. Вернутся при ${span(hoursOf(sums, people))}\u00A0ч`, from];
}

const years = span(both(ownModel, (cost) => yearsToReturn(cost)));
const worth = (people: number): string => sumOf(saved(people));

const [ownTeam] = cell(ownModel, TEAM, WORK);

const year = resources(
  ["Путь", "Проба, 2 человека", "Команда, 20 человек"],
  [
    {
      name: NAPARNIK,
      cells: [cell(naparnik, TRIAL, LEARNING), cell(naparnik, TEAM, LEARNING)],
    },
    {
      name: OWN,
      cells: [
        cell(ownModelTrial, TRIAL, WORK),
        [`${ownTeam}. При ${String(SURVEY_HOURS)}\u00A0ч нужно ${years} года`, WORK],
      ],
    },
    {
      name: ADP,
      cells: [
        [`${money(adpTrial)} без ADP`, COUNTED],
        [
          `${money(adpTeam)}. Поддержка еще около 20\u00A0млн\u00A0₽. Берут ради закрытого контура, не ради ИИ`,
          COUNTED,
        ],
      ],
    },
    {
      name: "Экономия по опросу",
      cells: [
        [worth(TRIAL), "наш расчет: 2 часа из опроса"],
        [worth(TEAM), "наш расчет: 2 часа из опроса"],
      ],
    },
  ],
  "Расходы за первый год",
);

const prices = toolTable(
  ["Что", "Цена", "Условие"],
  [
    {
      id: "price-edt",
      name: "Напарник в EDT",
      cells: [
        [
          "0\u00A0₽ до 01.02.2027. Потом цену сообщат письмом",
          ["Письмо фирмы 1С", "https://1c.ru/news/info.jsp?id=35186"],
        ],
        ["Нужен аккаунт 1С:ИТС"],
      ],
    },
    {
      id: "price-api",
      name: "Напарник по API",
      cells: [
        [
          "2\u00A0000, 4\u00A0500 или 10\u00A0000\u00A0₽ с человека в месяц",
          ["Портал 1С:ИТС", "https://portal.1c.ru/applications/1C-Second-Pilot"],
        ],
        ["Бета. После нее цены объявят заново. Десять человек сразу: дешевле на 10%"],
      ],
    },
    {
      id: "price-its",
      name: "1С:ИТС ПРОФ",
      cells: [
        [
          "75\u00A0924\u00A0₽ первый год, продление 63\u00A0276\u00A0₽",
          [
            "Инфостарт, с 27.11.2026",
            "https://infostart.ru/journal/news/mir-1s/stoimost-its-izmenitsya-s-27-noyabrya-prodlite-dogovor-seychas_2850202/",
          ],
        ],
        [
          "На сайте 1С прежние 68\u00A0400 и 57\u00A0000\u00A0₽: уточните у партнера",
          ["Тариф ПРОФ", "https://v8.1c.ru/its/tarify/its-prof/"],
        ],
      ],
    },
    {
      id: "price-gigacode",
      name: "GigaCode",
      cells: [
        [
          "Себе 0\u00A0₽. Компании 1\u00A0699\u00A0₽ в месяц, на своих серверах 3\u00A0500\u00A0₽",
          ["Тарифы", "https://gitverse.ru/features/gigacode/pricing/"],
        ],
        ["Языка 1С в списке нет. Цена за всех или за каждого, уточните"],
      ],
    },
    {
      id: "price-gigachat",
      name: "GigaChat в облаке",
      cells: [
        [
          "GigaChat-4-37B: 45\u00A0₽ за 1\u00A0млн токенов вопроса, 185\u00A0₽ за 1\u00A0млн токенов ответа",
          ["cloud.ru", "https://cloud.ru/products/evolution-foundation-models"],
        ],
        ["Токен: кусок слова"],
      ],
    },
    {
      id: "price-gigachat-own",
      name: "GigaChat на своих серверах",
      cells: [
        ["По запросу", ["ГигаЧат Бизнес", "https://gigaenterprise.ai/"]],
        [
          "Открытую GigaChat-4-37B нельзя брать ради дохода",
          ["Лицензия", "https://huggingface.co/ai-sage/GigaChat4-37B-A4B/blob/main/LICENSE.txt"],
        ],
      ],
    },
    {
      id: "price-qwen",
      name: "Qwen4-35B, сжатая FP8",
      cells: [
        [
          "0\u00A0₽, лицензия Apache 2.0",
          ["Карточка модели", "https://huggingface.co/Qwen/Qwen4-35B-A3B-FP8"],
        ],
        ["Весит 60\u00A0ГБ, нужна карта на 96\u00A0ГБ. На коде 1С не проверяли"],
      ],
    },
    {
      id: "price-card",
      name: "Видеокарта",
      cells: [
        [
          "96\u00A0ГБ: 3\u00A0043\u00A0200\u00A0₽. 48\u00A0ГБ: 1\u00A0255\u00A0200\u00A0₽",
          [
            "RTX PRO 6000",
            "https://serverflow.ru/catalog/komplektuyushchie/videokarty/videokarta-nvidia-rtx-pro-6000-blackwell-server-edition-96gb-gddr7/",
          ],
          ["L40S", "https://serverflow.ru/catalog/komplektuyushchie/videokarty/nvidia-l40s/"],
        ],
        ["Под заказ, 40-60 рабочих дней. Подойдет ли карта к серверу, спросите продавца"],
      ],
    },
    {
      id: "price-server",
      name: "Сервер",
      cells: [
        [
          "Новый, 192\u00A0ГБ и 32 ядра: 2\u00A0963\u00A0629\u00A0₽. В напольном корпусе с тремя картами по 96\u00A0ГБ: 9\u00A0200\u00A0000\u00A0₽. Подержанный, 128 ядер, 512\u00A0ГБ: 1\u00A0388\u00A0000\u00A0₽",
          [
            "XCOM",
            "https://www.xcom-shop.ru/xcomplx_amd_epyc_9354soc192gb_ddr5lsi_9361cv2x480gb_ssd__4x192tb_ssd__4x10tb_hdd2x1g__2x10g_sfp2x1200w_1387271.html",
          ],
          [
            "С картами",
            "https://serverflow.ru/catalog/ai-servers/phanteks-enthoo-pro-2-rtx-pro-6000-blackwell-max-q-96gb-epyc-9354/",
          ],
          [
            "Подержанный",
            "https://serverflow.ru/catalog/servery/supermicro-as-2023us-tr4-12lff-2/",
          ],
        ],
        ["Подержанный под заказ"],
      ],
    },
    {
      id: "price-onec",
      name: "Платформа 1С",
      cells: [
        [
          "Для пробы 53\u00A0100\u00A0₽, на 20 человек 272\u00A0900\u00A0₽, один раз",
          ["Письмо №33865", "https://1c.ru/news/info.jsp?id=33865"],
        ],
        ["Набор лицензий наш", ["Что вошло", "sources.html#infra-count"]],
      ],
    },
    {
      id: "price-adp",
      name: "ADP",
      cells: [
        [
          "От 360\u00A0000\u00A0₽ в год с человека",
          ["Migsoft", "https://migsoft.ru/astra-linux/astra-dev-platform"],
          ["Softmagazin", "https://www.softmagazin.ru/pao-gruppa-astra/"],
        ],
        ["Цены продавцов, у Астры по запросу", ["Состав контура", "infra.html#buy"]],
      ],
    },
    {
      id: "price-termidesk",
      name: "Termidesk",
      cells: [
        [
          "10\u00A0120\u00A0₽ за подключение на год",
          ["Продавец", "https://infars.ru/software/product/termidesk/"],
        ],
        ["Старая редакция, новую уточните"],
      ],
    },
    {
      id: "price-free",
      name: Object.values(exampleTools)
        .map(({ name }) => name)
        .join(", "),
      cells: [
        [
          "0\u00A0₽, код открыт",
          [exampleTools.oneScript.name, "https://github.com/EvilBeaver/OneScript"],
          [exampleTools.bsl.name, "https://github.com/1c-syntax/bsl-language-server"],
          [exampleTools.unit.name, "https://github.com/bia-technologies/yaxunit"],
          [exampleTools.vanessa.name, "https://github.com/Pr-Mex/vanessa-automation"],
          [exampleTools.sync.name, "https://github.com/oscript-library/gitsync"],
        ],
        ["Лицензии проектов", ...Object.values(exampleTools).map(exampleLink)],
      ],
    },
  ],
  "Цены",
);

const part = (heading: string, html: string): string =>
  `<section class="part"><h2>${heading}</h2>${html}</section>`;

const how = `<details class="how"><summary>Как считали</summary><ul>${[
  "<b>Факт:</b> цены из таблицы ниже",
  "<b>Допущение:</b> в году 46 рабочих недель. Учеба: Напарник 10&nbsp;ч, своя модель 8&nbsp;ч на человека. Настройка своей модели 200&nbsp;ч, присмотр 8&nbsp;ч в неделю; для пробы 60 и 2&nbsp;ч",
  "<b>Напарник:</b> меньшее число без доплаты, как до 01.02.2027. Большее с самым дорогим API без скидки за десять человек и новым договором ИТС. Что будет после этой даты, фирма не объявила",
  "<b>Своя модель:</b> сама модель бесплатная, Qwen4. Меньшее число с одной картой на 96&nbsp;ГБ, большее с тремя. Для пробы меньшее, если сервер уже есть. Хватит ли карт на 20 человек, не проверяли. Опроса о ней нет: берем те же 2 часа. Со второго года считаем только присмотр, без продления гарантии",
  "<b>ADP:</b> меньшее число с подержанными серверами, большее с новыми, для команды еще три карты и лицензии. Новый сервер на 64 ядра считаем как два по 32. Termidesk: 20 подключений",
  "<b>Не вошли:</b> электричество, Windows, гипервизор и поддержка ADP. Одна поддержка, 5,5 ставки, стоит около 20&nbsp;млн&nbsp;₽ в год при том же часе",
]
  .map((line) => `<li>${line}</li>`)
  .join("")}</ul></details>`;

const main = `<div class="hero"><h1>Сколько стоит ИИ и когда окупится</h1><p class="lead"><b>При часе 2&nbsp;000&nbsp;₽ Напарник окупится за год даже на самом дорогом нынешнем тарифе, если сэкономит каждому из 20 человек 1,6 часа в неделю. Своей модели нужно от 4 до 6 часов</b></p><p class="lead">В <a href="sources.html#magnit">опросе 2025 года</a> о Напарнике назвали около 2 часов, но почти треть экономии не увидела. Замера нет, ускорение всей команды не доказано</p></div>
${part(
  "Сколько часов в неделю вернут деньги за год",
  payback(
    [
      { name: NAPARNIK, costs: naparnik, kind: "ai" },
      { name: OWN, costs: ownModel, kind: "ai" },
      {
        name: ADP,
        hours: hoursOf(adpTeam, TEAM),
        only: `Только для ${String(TEAM)} человек и часа ${HOUR.toLocaleString("ru-RU")}\u00A0₽`,
        kind: "plain",
      },
    ],
    SURVEY_HOURS,
  ) +
    note(
      "Черта: 2 часа из опроса. Светлые клетки: если выйдет дороже. Стрелка: больше 10 часов. Час работы 2\u00A0000\u00A0₽: наше допущение. Сэкономленный час вернет деньги, только если занят работой",
    ),
)}
${part("Расходы за первый год", year)}
${how}
<div class="prices">${part("Цены на 24.12.2026", prices)}</div>
${button(TOOLS, "Как подключить команду")}
<script src="page-controls.js" defer></script>`;

export const price: GuidePage = {
  output: "price.html",
  heading: NAME,
  description:
    "Цены 1С:Напарника, GigaChat и серверов и сколько часов в неделю ИИ должен экономить, чтобы окупиться.",
  back: `<a class="back" href="${TOOLS}">${icon("left")}Процесс с ИИ</a>`,
  style: "styles/sections.css",
  main,
};
