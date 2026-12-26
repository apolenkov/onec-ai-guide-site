// The stage "review" without the AI and with it. Only this file holds its texts and pictures.

// Without the AI the reviewer finds a function named differently from what the test expects.
// With the AI the code is the end of the call shown at the stage "code" with one line added by us:
// the rule of the example warns and never stops the order.

import { checkList } from "../../components/lists.ts";
import { bslCode } from "../../components/screens/code.ts";
import { aiBubble, decided } from "../../components/speech.ts";
import { compact, recommended, type StageView } from "../../components/walk.ts";
import { messageCall } from "../../example-code.ts";
import { aiProofs, standardProofs } from "../../reference.ts";

const WRONG_NAME = "Функция НужноПредупреждениеБезТелефона(Телефон, Проведение) Экспорт";
const RIGHT_NAME = "Функция НужноПредупреждениеОТелефоне(Телефон, Проведение) Экспорт";

const WRONG_LINE = "Отказ = Истина;";
const WRONG_CALL = compact([...messageCall, `\t\t${WRONG_LINE}`]);

export const review: StageView = {
  standard: {
    does: "проверяет правку",
    tool: "Проверка конфигурации, BSL\u00A0LS",
    picture:
      checkList([
        ["ok", "Проверка конфигурации"],
        ["ok", "BSL\u00A0LS: код по правилам"],
        ["fail", "Тест ждал другое имя функции"],
      ]) +
      bslCode({
        title: "Общий модуль",
        code: `${WRONG_NAME}\n${RIGHT_NAME}`,
        removed: [WRONG_NAME],
        added: [RIGHT_NAME],
      }),
    tried: {
      ran: "на заказе прошли CheckConfig и CheckModules. 16 ключей — отдельная проба расширения. В задании имени не было. Основную правку проверила другая модель. Учебная 1С, 25.12.2026: добавили процедуру, по строкам 4 новых замечания, по тексту и числу 3",
    },
    result: ["Имя исправлено"],
    source:
      recommended("проверять с максимальными настройками") +
      '<a href="faq.html#one-module">Повторить</a>',
    proof: standardProofs.review,
  },
  withAi: {
    picture:
      bslCode({ title: "Ошибку добавили мы", code: WRONG_CALL, marked: [WRONG_LINE] }) +
      aiBubble("Эта строка отменит запись, и заказ не проведется"),
    decision: decided("Убрать строку"),
    proof: aiProofs.review,
  },
};
