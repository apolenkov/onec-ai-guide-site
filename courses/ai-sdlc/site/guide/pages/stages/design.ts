// The stage "design" without the AI and with it. Only this file holds its texts and pictures.

import { objectTree, papers, type TreeNode } from "../../components/lists.ts";
import { bubble, decided, note } from "../../components/speech.ts";
import { recommended, type StageView } from "../../components/walk.ts";
import { standardProofs } from "../../reference.ts";

const configuration: readonly TreeNode[] = [
  {
    name: "Общие модули",
    children: [{ name: "ЗаказыПокупателейКлиентСервер", found: true }],
  },
  {
    name: "Документы",
    children: [
      {
        name: "Заказ покупателя",
        children: [
          { name: "Реквизит «Телефон»", found: true },
          { name: "Модуль формы", found: true },
          { name: "Модуль объекта" },
        ],
      },
    ],
  },
];

export const design: StageView = {
  standard: {
    does: "ищет в конфигурации, что менять",
    tool: "Дерево конфигурации",
    picture: objectTree(configuration, "менять здесь"),
    result: [
      "Документ: реквизит «Телефон»",
      "Модуль: новая функция",
      "Форма: поле и вызов функции",
    ],
    source:
      recommended("открывать для правки только то, что меняете") +
      note(
        '<a href="https://its.1c.ru/db/content/metod8dev/src/developers/platform/metod/query/i8102594.htm">Методика 1С</a>: в «СрезПоследних» условие по реквизиту в параметрах и в ГДЕ дает разный результат. Проверили, совпало',
      ),
    proof: standardProofs.design,
  },
  withAi: {
    picture: papers(["Правило положить в общий модуль", "Сообщение показать в форме"], "ai"),
    decision: bubble("Права и записи учета не трогаем") + decided("Берем оба места"),
  },
};
