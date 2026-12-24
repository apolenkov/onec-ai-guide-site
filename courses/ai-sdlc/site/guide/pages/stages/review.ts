// The stage "review" without the AI and with it. Only this file holds its texts and pictures.

// The code is the end of the call shown at the stage "code" with one line added by us: the rule of the example
// warns and never stops the order.

import { checkList } from "../../components/lists.ts";
import { bslCode } from "../../components/screens/code.ts";
import { aiBubble, decided } from "../../components/speech.ts";
import { compact, recommended, type StageView } from "../../components/walk.ts";
import { messageCall } from "../../example-code.ts";

const WRONG_LINE = "Отказ = Истина;";
const WRONG_CALL = compact([...messageCall, `\t${WRONG_LINE}`]);

export const review: StageView = {
  standard: {
    does: "читает правку и запускает проверки",
    tool: "Проверка конфигурации, BSL\u00A0LS",
    picture:
      checkList([
        ["ok", "Проверка конфигурации"],
        ["ok", "BSL\u00A0LS: код по правилам"],
        ["fail", "Лишняя строка: заказ не проведется"],
      ]) + bslCode({ title: "Модуль формы", code: WRONG_CALL, removed: [WRONG_LINE] }),
    tried: { ran: "Обе проверки лишнюю строку не заметили: ее видит только человек" },
    result: ["Замечание исправлено, проверки пройдены"],
    source: recommended("проверять с максимальными настройками"),
  },
  withAi: {
    picture:
      bslCode({ title: "Ошибку добавили мы", code: WRONG_CALL, marked: [WRONG_LINE] }) +
      aiBubble("Эта строка отменит запись, и заказ не проведется"),
    decision: decided("Убрать строку"),
  },
};
