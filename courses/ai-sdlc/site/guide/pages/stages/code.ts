// The stage "code" without the AI and with it. Only this file holds its texts and pictures.

// The BSL is cut from guide/reference, the real work of the example, so the page cannot drift from its files.

import { bslCode } from "../../components/screens/code.ts";
import { bubble, decided } from "../../components/speech.ts";
import { compact, recommended, type StageView } from "../../components/walk.ts";
import { cut, formCall } from "../../example-code.ts";
import { aiProofs, standardProofs } from "../../reference.ts";

export const code: StageView = {
  standard: {
    does: "захватывает модуль в хранилище или берет ветку Git",
    tool: "Конфигуратор или EDT",
    picture: bslCode({
      title: "Общий модуль",
      code: compact(cut("rule.bsl", "Функция", "КонецФункции")),
    }),
    tried: {
      ran: "1С приняла правило. 26.12.2026 создали хранилище на учебной 1С 8.5.4, поместили пять версий от двух авторов",
      not: "EDT",
    },
    result: ["Правка с комментарием: номер и название проекта"],
    source: recommended("без комментария в хранилище не помещать"),
    proof: standardProofs.code,
  },
  withAi: {
    picture: bslCode({ title: "Модуль формы, перед записью", code: compact(formCall), ai: true }),
    decision: bubble("Прочитал: заказ не блокируется") + decided("Отдаю на ревью"),
    wide: true,
    proof: aiProofs.code,
  },
};
