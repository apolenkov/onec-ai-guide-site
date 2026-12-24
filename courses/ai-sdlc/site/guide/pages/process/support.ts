// The stage "support". Only this file holds its text and pictures.
// The order comes from the site: the exchange was left out of the plan at the stage "design".

import { papers } from "../../components/lists.ts";
import { onecWindow } from "../../components/screens/onec-window.ts";
import { decided, note } from "../../components/speech.ts";
import type { StagePage } from "../../stage-page.ts";

export const support: StagePage = {
  id: "support",
  heading: "Поддержка: разобрать обращения",
  description:
    "Как ИИ раскладывает обращения пользователей 1С по темам, а человек повторяет ошибку.",
  scene: {
    before: {
      who: "Менеджеры",
      picture:
        papers([
          "Заказ с сайта пришел без адреса",
          "Курьер не знал, куда ехать",
          "Где накладная?",
        ]) + note("Имена и телефоны убрали до отправки в ИИ"),
    },
    ai: papers(["Тема: адрес, два обращения", "Тема: печать, одно"], "ai"),
    decision: {
      who: "Поддержка повторяет на копии базы",
      picture:
        onecWindow({
          title: "Загрузка заказа с сайта",
          commands: ["Загрузить"],
          done: "Загружен",
          fields: [["Адрес", ""]],
        }) +
        papers(["Предупреждения нет", "Заказы с сайта в план не входили"]) +
        decided("Заводим новую заявку"),
    },
    result: {
      title: "Новая заявка",
      items: [{ text: "Проверять адрес и в заказах с сайта", team: true }],
    },
    returnsTo: "requirements",
  },
};
