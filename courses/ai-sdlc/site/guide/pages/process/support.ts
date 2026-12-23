// The stage "support". Only this file holds its text and pictures.
// The order comes from the site: the exchange was left out of the plan at the stage "design".

import { checkList, papers } from "../../components/lists.ts";
import { onecWindow } from "../../components/onec-window.ts";
import { decided } from "../../components/speech.ts";
import type { StagePage } from "../../stage-page.ts";

export const support: StagePage = {
  id: "support",
  heading: "Поддержка: разобрать обращения",
  description:
    "Как ИИ раскладывает обращения пользователей 1С по темам, а человек повторяет ошибку.",
  scene: {
    before: {
      who: "Менеджеры (без имен и телефонов)",
      picture: papers([
        "Заказ с сайта пришел без адреса",
        "Курьер не знал, куда ехать",
        "Где накладная?",
      ]),
    },
    ai: papers(["Тема «Адрес»: два обращения", "Тема «Печать»: одно"], "ai"),
    decision: {
      who: "Поддержка повторяет на копии базы",
      picture:
        onecWindow({
          title: "Загрузка заказа с сайта",
          commands: ["Загрузить"],
          done: "Загружен",
          fields: [["Адрес", ""]],
        }) +
        checkList([["fail", "Предупреждение"]]) +
        decided("Обмен в план не входил"),
    },
    result: { title: "Новая заявка", items: ["Проверять адрес и в заказах с сайта"] },
    returnsTo: "requirements",
  },
};
