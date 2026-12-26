// The stage "delivery" without the AI and with it. Only this file holds its texts and pictures.

import { icon, type IconName } from "../../components/icons.ts";
import { aiBubble, bubble, decided, note } from "../../components/speech.ts";
import type { StageView } from "../../components/walk.ts";
import { standardProofs } from "../../reference.ts";

const rollout: readonly (readonly [sign: IconName, title: string])[] = [
  ["box", "Копия базы"],
  ["download", "Обновление"],
  ["checks", "Проверка на заказе"],
];

const shownRollout = rollout
  .map(([sign, title]) => `<li><span class="dot">${icon(sign)}</span><b>${title}</b></li>`)
  .join("");

export const delivery: StageView = {
  standard: {
    does: "обновляет базу",
    tool: "Копия базы, обновление",
    picture: `<ol class="walk-steps">${shownRollout}</ol><p class="walk-fork">${icon("back")}<span>Новых заказов после копии нет: верните копию. Есть: копию не загружайте, выпустите исправление</span></p>`,
    tried: {
      ran: "выпуск репетировали на учебной базе, рабочей у нас нет. Откат стер новые заказы",
    },
    result: ["Версия установлена", "Менеджеры предупреждены"],
    source:
      note('<a href="sources.html#backup">Копия перед обновлением</a>') +
      note(
        "Проверяйте отдельно: в /LoadCfg /UpdateDBCfg /CheckModules выполнилась только проверка",
      ),
    proof: standardProofs.delivery,
  },
  withAi: {
    picture: aiBubble("Текст коммита: предупредить о пустом телефоне"),
    decision:
      bubble("Письмо менеджерам: без телефона 1С предупредит и проведет заказ") +
      decided("Разрешаю выпуск"),
  },
};
