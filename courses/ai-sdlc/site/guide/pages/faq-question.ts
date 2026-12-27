import { escapeHtml } from "../../html-text.ts";

export interface Question {
  id: string;
  jump: string;
  question: string;
  answer: string;
  /** В HTML с подтверждением приводим вывод программы или запись проверки. */
  proof: string;
  /** В строке «Откуда» указываем источник подтверждения. */
  from: string;
  /** Под заголовком «Повторить самому» скрываем только команды. */
  repeat: string;
}

export function rawCommands(name: string, text: string): string {
  return `<div class="commands"><p>${name}</p><pre tabindex="0" role="group" aria-label="${name}"><code>${escapeHtml(text)}</code></pre></div>`;
}

/** Что нужно учесть перед запуском Конфигуратора в Windows. */
export const WINDOWS =
  'Команды для окна cmd, где вместо B: start /wait "" "C:\\Program Files\\1cv8\\ВЕРСИЯ\\bin\\1cv8.exe"\nСначала создайте папку: mkdir C:\\proba\nВ конец каждой команды с B добавьте /DisableStartupDialogs /DisableStartupMessages\nБаза на сервере: /S "сервер\\база" вместо /F. Вход: /N "имя" /P "пароль"\nКод возврата сразу после команды: echo %ERRORLEVEL%\nКонфигуратор закройте. Команды для Windows мы не запускали, пробовали на Linux\n\n';
