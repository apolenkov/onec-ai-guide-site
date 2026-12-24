// Where a workplace of 1C stands and how a developer connects to it.

import { places } from "../components/diagrams/net.ts";
import { options } from "../components/lists.ts";

export const workplaces = options(
  [
    {
      title: "1. На ноутбуке",
      picture: `${places([
        ["Ноутбук", ["EDT"]],
        ["Рядом", ["Сборка"]],
        ["ADP", ["Код"]],
      ])}<p>Для пробы: 1-2 человека. Код лежит на ноутбуке</p>`,
    },
    {
      title: "2. Рядом с ADP",
      picture: `${places([
        ["Ноутбук", []],
        ["Рядом", ["EDT", "Сборка"]],
        ["ADP", ["Код"]],
      ])}<p>На ноутбуке кода нет. Стол собираете сами</p>`,
      chosen: "Советуем команде",
    },
    {
      title: "3. Внутри ADP",
      picture: `${places([
        ["Ноутбук", []],
        ["Рядом", []],
        ["ADP", ["EDT?", "Сборка?", "Код"]],
      ])}<p>Удаленного стола и шаблона для 1С в ADP не нашли</p>`,
    },
  ],
  { inPart: true },
);

export const connections = options(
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
