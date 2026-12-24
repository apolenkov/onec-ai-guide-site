// The stage "code" without the AI and with it. Only this file holds its texts and pictures.

// The BSL is cut from examples/order-address, so the page cannot drift from the tested example.

import { bslCode } from "../../components/screens/code.ts";
import { bubble, decided } from "../../components/speech.ts";
import { compact, recommended, type StageView } from "../../components/walk.ts";
import { cut, formCall } from "../../example-code.ts";

export const code: StageView = {
  standard: {
    does: "захватывает модуль в хранилище или берет ветку Git, пишет правило",
    tool: "Конфигуратор или EDT",
    picture: bslCode({
      title: "Общий модуль, учебный пример",
      code: compact(cut("common-module.bsl", "Функция", "КонецФункции")),
    }),
    tried: {
      ran: "Правило загрузили, 1С приняла его без ошибок",
      not: "Хранилище не пробовали: в учебной версии его нет",
    },
    result: ["Правка с комментарием: номер и название проекта"],
    source: recommended("без комментария в хранилище не помещать"),
  },
  withAi: {
    picture: bslCode({ title: "Модуль формы, перед записью", code: compact(formCall), ai: true }),
    decision: bubble("Прочитал: заказ не блокируется") + decided("Отдаю на ревью"),
    wide: true,
  },
};
