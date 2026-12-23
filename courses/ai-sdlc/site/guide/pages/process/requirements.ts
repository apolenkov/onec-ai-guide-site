// The stage "requirements": the sample for the other stages. Only this file holds its text and pictures.

import { options, papers, terms } from "../../components/lists.ts";
import { type OnecWindow, onecWindow } from "../../components/onec-window.ts";
import { bubble } from "../../components/speech.ts";
import type { StagePage } from "../../stage-page.ts";

const order: OnecWindow = {
  title: "Заказ покупателя",
  commands: ["Провести", "Записать"],
  fields: [
    ["Клиент", "Ромашка"],
    ["Адрес", ""],
  ],
};

export const requirements: StagePage = {
  id: "requirements",
  heading: "Требования: что должна сделать 1С",
  description: "Как 1С:Напарник выделяет требования, а заказчик выбирает, что сделает программа.",
  scene: {
    before: { who: "Заказчик", picture: bubble("Пусть 1С предупреждает, если адрес пустой") },
    ai: papers(["Проверить адрес в заказе", "Показать предупреждение"], "ai"),
    decision: {
      who: "Заказчик выбирает",
      picture: options([
        {
          title: "Ждать ответа",
          picture: onecWindow({
            ...order,
            question: { text: "Адрес пустой. Провести?", answers: ["Да", "Нет"] },
          }),
        },
        {
          title: "Сразу провести",
          picture: onecWindow({ ...order, done: "Проведен", warning: "Адрес не заполнен" }),
          chosen: "Так решил заказчик",
        },
      ]),
    },
    words: terms([
      ["Записать", "сохранить черновик", "draft"],
      ["Провести", "подтвердить: заказ попадает в учет", "commit"],
    ]),
    result: {
      title: "Технический проект",
      items: [
        "Адрес есть: провести молча",
        "Адреса нет: предупредить и провести",
        "Черновик: сохранить молча",
      ],
    },
  },
  task: `Выдели ключевые требования из ТЗ.

Дано: «Пусть 1С предупреждает, если в заказе покупателя пустой адрес доставки». Если приложен файл (TXT, MD или картинка), бери ТЗ из него.

Верни: нумерованный список, одно требование в строке, рядом цитата из ТЗ.

Нельзя: додумывать, чего в ТЗ нет; менять код и объекты.`,
};
