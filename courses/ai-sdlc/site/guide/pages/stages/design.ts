// The stage "design" without the AI and with it. Only this file holds its texts and pictures.

import { objectTree, papers, type TreeNode } from "../../components/lists.ts";
import { bubble, decided } from "../../components/speech.ts";
import { recommended, type StageView } from "../../components/walk.ts";

const configuration: readonly TreeNode[] = [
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
];

export const design: StageView = {
  standard: {
    does: "ищет в конфигурации, что менять",
    tool: "Дерево конфигурации",
    picture: objectTree(configuration, { found: "менять здесь" }),
    result: ["Модуль: новая функция", "Форма: вызов функции", "Заказы с сайта: отдельной задачей"],
    source: recommended("открывать для правки только то, что меняете"),
  },
  withAi: {
    picture: papers(["Правило положить в общий модуль", "Сообщение показать в форме"], "ai"),
    decision: bubble("Права и записи учета не трогаем") + decided("Берем оба места"),
  },
};
