// What to buy and whom to call for a trial and for a team, and the steps of the pilot.
// The numbers are read in documents and counted by us (sources.html#infra-count); nobody has run it.

import { pilot, resources } from "../components/diagrams/net.ts";
import { note } from "../components/speech.ts";
import { money, teamServers, trialServer } from "../economy.ts";

const ESTIMATE = "оценка";
const DOCUMENTED = "документация";
const SHOPS = "оценка по ценам магазинов, 24.12.2026";

const need = resources(
  ["Нужно", "Проба, 1-2 человека", "Команда, 20 человек"],
  [
    {
      name: "Серверы, всего",
      total: true,
      cells: [
        ["1 сервер: 32 ядра, 192\u00A0ГБ, 2\u00A0ТБ", ESTIMATE],
        ["4 сервера по 64 ядра, 384\u00A0ГБ. Диски 14\u00A0ТБ, 3\u00A0GPU", ESTIMATE],
      ],
    },
    {
      name: "1. Удаленный стол",
      cells: [
        ["2 стола по 8 ядер, 32\u00A0ГБ, 200\u00A0ГБ", ESTIMATE],
        ["20 таких же. Вход: Termidesk, 14 узлов", ESTIMATE],
      ],
    },
    {
      name: "2. Код",
      cells: [
        ["GitFlic без ADP: 2 ядра, 4\u00A0ГБ, 25\u00A0ГБ", DOCUMENTED],
        ["ADP: 36\u00A0CPU (считаем ядрами), 84\u00A0ГБ, 420\u00A0ГБ, 3\u00A0GPU", DOCUMENTED],
      ],
    },
    {
      name: "3. Сборка 1С",
      cells: [
        ["1 машина: 8 ядер, 32\u00A0ГБ, 200\u00A0ГБ", ESTIMATE],
        ["3 такие же", ESTIMATE],
      ],
    },
    {
      name: "4. Сервер 1С",
      cells: [
        ["8 ядер, 16\u00A0ГБ, 200\u00A0ГБ", ESTIMATE],
        ["16 ядер, 64\u00A0ГБ, 1\u00A0ТБ", ESTIMATE],
      ],
    },
    {
      name: "Цена серверов",
      cells: [
        [money(trialServer), SHOPS],
        [`${money(teamServers)} с GPU`, SHOPS],
      ],
    },
    {
      name: "Лицензии",
      cells: [
        ["1С: 53\u00A0100\u00A0₽ разово. GitFlic, EDT: 0\u00A0₽", "цены фирм, набор наш"],
        [
          "ADP: 7,2\u00A0млн\u00A0₽ в год. Termidesk: 202\u00A0400\u00A0₽ в год. 1С: 272\u00A0900\u00A0₽ разово",
          "цены продавцов и фирмы 1С, набор наш; у Termidesk цена старой редакции, новую уточните",
        ],
      ],
    },
    {
      name: "Люди",
      cells: [
        ["2 разработчика. Помощь, ставки: DevOps 0,5, админ 1С 0,25, безопасность 0,1", ESTIMATE],
        [
          "20 разработчиков. Поддержка, ставки: платформа 2, виртуализация 1, админ 1С 1, сборка 1, безопасность 0,5",
          ESTIMATE,
        ],
      ],
    },
  ],
);

const sum =
  '<p class="buy-sum"><b>Проба: 1 сервер. Команда, 20 человек: 4 сервера и 3 GPU.</b> Это наша оценка</p>';

export const purchase = [
  sum,
  need,
  note(
    "Ядра в строках 1, 3 и 4 виртуальные: два на одно физическое, в итоге физические. У ADP взят минимум, число людей документ не называет",
  ),
  note(
    'Не посчитаны Windows, гипервизор, ИТС. <a href="sources.html#infra-count">Как считали</a>. <a href="price.html#price-server">Цены серверов</a>. <a href="price.html">Окупится ли ИИ</a>',
  ),
  note("Дорого? GitFlic ставят без ADP бесплатно, но без правил одобрения слияний"),
].join("");

export const pilotSteps = pilot("Пилот по шагам, наш план", [
  "Ответы Астры, показ ADP, своя безопасность",
  "Вход только с компьютеров из списка компании",
  "Полный день в EDT без помех",
  "Лицензия 1С работает и на новом столе",
  "Двое правят форму через Git: слияние без потерь",
  "Пять сборок подряд без ошибок",
  "Две недели: задачи дошли до тестовой базы",
]);
