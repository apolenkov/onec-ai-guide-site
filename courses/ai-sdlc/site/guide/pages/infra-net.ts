// The picture of the company: where the code goes, what stands beside ADP and where the question to the AI goes.

import { aiFork, node, sides, wire } from "../components/diagrams/net.ts";
import { aiTools } from "../stages.ts";

const DESK = "Удаленный стол";
const toolLink = `<a href="sources.html#${aiTools.naparnik.id}">${aiTools.naparnik.name}</a>`;

const way = [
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
];

const release = [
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
];

const net = [
  '<h2 class="hidden-text">Схема развертывания</h2>',
  sides,
  ...way,
  ...release,
  aiFork(DESK, "GigaChat, с EDT не пробовали", toolLink),
].join("");

export const companyNet = `<div class="net net-adp">${net}</div>`;
