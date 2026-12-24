// Astra Dev Platform for a team of 1C: what stands beside it, what to buy, a day of a developer and the steps of a pilot.
// The numbers are read in documents and counted by us (sources.html#infra-count); nobody has run it.

import {
  aiFork,
  day,
  node,
  parts,
  pilot,
  places,
  resources,
  sides,
  wire,
} from "../components/diagrams/net.ts";
import { icon } from "../components/icons.ts";
import type { GuidePage } from "../components/layout.ts";
import { options } from "../components/lists.ts";
import { button, note } from "../components/speech.ts";
import { money, teamServers, trialServer } from "../economy.ts";
import { aiTools } from "../stages.ts";

/** The name of the tab; the heading of the page says more. */
const NAME = "Astra Dev Platform для 1С";
const DESK = "Удаленный стол";
const INFRA = "infra.html";
const toolLink = `<a href="sources.html#${aiTools.naparnik.id}">${aiTools.naparnik.name}</a>`;

const net = [
  '<h2 class="hidden-text">Схема развертывания</h2>',
  sides,
  node({
    place: "n-pc",
    kind: "plain",
    icon: "person",
    title: "Ноутбук",
    text: "только экран, кода нет",
  }),
  wire("a-pc", "экран"),
  node({
    place: "n-desk",
    kind: "onec",
    icon: "code",
    title: `1. ${DESK}`,
    text: "Windows на каждого: EDT, своя база",
  }),
  wire("a-git", "код"),
  node({
    place: "n-adp",
    kind: "plain",
    icon: "tree",
    title: "2. ADP",
    text: "GitFlic: задачи, код, слияния",
  }),
  wire("a-ci", "задание"),
  node({
    place: "n-run",
    kind: "onec",
    icon: "checks",
    title: "3. Сборка 1С",
    text: "отдельная Windows: EDT, тесты",
  }),
  wire("a-out wire-down", "сборка"),
  node({
    place: "n-srv",
    kind: "onec",
    icon: "box",
    title: "4. Сервер 1С",
    text: "тестовые базы без личных данных",
  }),
  wire("a-prod wire-down", "приемка"),
  node({
    place: "n-out",
    kind: "person",
    icon: "person",
    title: "Выпуск",
    text: "в рабочую базу, решает человек",
  }),
  '<p class="net-key">Желтое ставите сами, от ADP только номер 2</p>',
  aiFork(DESK, "GigaChat, с EDT не пробовали", toolLink),
].join("");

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
        ["ADP: 36\u00A0CPU, 84\u00A0ГБ, 420\u00A0ГБ, 3\u00A0GPU", DOCUMENTED],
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
          "цены продавцов и фирмы 1С, набор наш; Termidesk по старой редакции",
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

const hours = day([
  { time: "9:00", title: "Вход", text: "открывает свой стол", kind: "onec" },
  { time: "9:15", title: "Ветка", text: "берет задачу", kind: "plain" },
  { time: "9:30", title: "Код", text: "пишет, отлаживает в EDT", kind: "onec" },
  { time: "14:00", title: "Отправка", text: "просит слить ветку", kind: "plain" },
  { time: "14:05", title: "Сборка", text: "полчаса, человек свободен", kind: "onec" },
  { time: "15:00", title: "Ревью", text: "исправляет замечания", kind: "plain" },
  { time: "16:30", title: "Слияние", text: "разрешает коллега", kind: "person" },
  { time: "ночь", title: "Тест", text: "база обновляется сама", kind: "onec" },
]);

const needed = parts([
  { icon: "tree", title: "GitFlic", text: "код, задачи, слияния", answer: "нужно", needed: true },
  {
    icon: "box",
    title: "Боцман",
    text: "Kubernetes под платформой",
    answer: "основа",
    needed: true,
  },
  {
    icon: "terminal",
    title: "Портал",
    text: "шаблоны Go, Java, Python, C#, TypeScript, React",
    answer: "шаблона 1С нет",
  },
  { icon: "up", title: "ArgoCD", text: "выкладка в Kubernetes", answer: "не для базы 1С, оценка" },
  {
    icon: "ai",
    title: "ИИ-агенты",
    text: "правят код и просят слить; работают в отдельной среде на подчиненном кластере",
    answer: "модель и 1С не названы",
  },
  { icon: "code", title: "OpenIDE", text: "редактор", answer: "планов по 1С не объявили" },
]);

const connect = options(
  [
    {
      title: "Клиент Termidesk",
      picture: `${places([
        ["Ноутбук", ["экран"]],
        ["Стол", ["EDT"]],
      ])}<p>Окно своего стола на ноутбуке</p>`,
      chosen: "Советуем",
    },
    {
      title: "Браузер",
      picture: `${places([
        ["Ноутбук", ["HTML5"]],
        ["Стол", ["EDT"]],
      ])}<p>Тот же стол, ничего не ставить. Сами не проверяли</p>`,
    },
    {
      title: "Своя IDE по SSH",
      picture: `${places([
        ["Ноутбук", ["OpenIDE"]],
        ["Сервер", ["код"]],
      ])}<p>OpenIDE работает на ноутбуке. Для EDT такого способа не нашли</p>`,
    },
  ],
  { inPart: true },
);

const steps = pilot("Пилот по шагам", [
  "Ответы Астры, показ ADP, своя безопасность",
  "Полный день в EDT без помех",
  "Двое правят форму через Git: слияние без потерь",
  "Пять сборок подряд без ошибок",
  "Две недели: задачи дошли до тестовой базы",
]);

const part = (heading: string, html: string): string =>
  `<section class="part"><h2>${heading}</h2>${html}</section>`;

const main = `<p><a class="back" href="${INFRA}">${icon("left")}Инфраструктура</a></p>
<div class="hero"><h1>${NAME}: что нужно и как это будет</h1><p class="lead">ADP хранит код и дает задание на сборку. Стол, машину сборки и сервер 1С ставите рядом</p><p class="lead"><b>Проба: 1 сервер. Команда, 20 человек: 4 сервера и 3 GPU.</b> Это наша оценка</p></div>
<div class="net net-adp">${net}</div>
${part(
  "Что нужно купить и кого позвать",
  need +
    note(
      "Ядра столов, сборки и серверов виртуальные: два на одно физическое. У ADP взят минимум, число людей документ не называет",
    ) +
    note(
      'Не посчитаны Windows, гипервизор, ИТС. <a href="sources.html#infra-count">Как считали</a>. <a href="price.html#price-server">Цены серверов</a>. <a href="price.html">Окупится ли ИИ</a>',
    ) +
    note("Дорого? GitFlic ставят без ADP бесплатно, но без правил одобрения слияний"),
)}
${part("День разработчика", hours + note("Пример дня, время примерное. Ночное обновление настраиваете сами"))}
${part("Что из ADP нужно 1С", needed)}
${part("Как разработчик подключается", connect)}
${steps}
${note("Шаг не прошел: дальше не покупаем")}
${note("Документы на 23.12.2026, ничего не запускали")}
${button("sources.html#team-and-infra", "Источники")}`;

export const adp: GuidePage = {
  output: "adp.html",
  heading: NAME,
  description: "Astra Dev Platform для 1С: серверы, лицензии, день разработчика и пилот.",
  style: "styles/sections.css",
  main,
};
