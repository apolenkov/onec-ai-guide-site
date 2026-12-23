// The stage "design". Only this file holds its text and pictures.

import { objectTree, papers } from "../../components/lists.ts";
import { bubble, decided } from "../../components/speech.ts";
import type { StagePage } from "../../stage-page.ts";

export const design: StagePage = {
  id: "design",
  heading: "Проектирование: где менять",
  description: "Как найти место правки в конфигурации 1С с помощью ИИ.",
  scene: {
    before: { who: "Разработчик", picture: bubble("Где проверять адрес?") },
    ai: objectTree(
      [
        {
          name: "Общие модули",
          typescript: "utils.ts",
          children: [{ name: "ЗаказыПокупателейКлиентСервер", found: true }],
        },
        {
          name: "Документы",
          typescript: "сущности с формой",
          children: [
            {
              name: "Заказ покупателя",
              children: [{ name: "Модуль формы", found: true }, { name: "Модуль объекта" }],
            },
          ],
        },
      ],
      { ai: true },
    ),
    decision: {
      who: "Разработчик",
      picture:
        papers(["Модуль решает, нужно ли предупреждать", "Форма показывает сообщение"]) +
        decided("Берем оба места"),
    },
    result: {
      title: "План правки",
      items: [
        "Новая функция в модуле, вызов в форме",
        "Права и записи учета не трогаем",
        "Заказы с сайта: отдельной задачей",
      ],
    },
    wide: "even",
  },
};
