// One question of the page faq.html and the block of commands that repeats its proof.

import { escapeHtml } from "../../html-text.ts";

/** One question: its place, its answer, what the program output, where it came from and what to run. */
export interface Question {
  id: string;
  jump: string;
  question: string;
  answer: string;
  /** HTML of the proof: the output of the program, or the record with its own links. */
  proof: string;
  /** The line allow-cyrillic: «Откуда» is the page word that names where the proof lives. */
  from: string;
  /** HTML under the summary "Повторить самому" (allow-cyrillic: a page word quoted): only commands stay hidden. */
  repeat: string;
}

/** Commands of the Configurator with notes: a light block like the commands to copy, without its button. */
export function rawCommands(name: string, text: string): string {
  return `<div class="commands"><p>${name}</p><pre tabindex="0" role="group" aria-label="${name}"><code>${escapeHtml(text)}</code></pre></div>`;
}

/** What to know before any command of the Configurator on Windows. */
export const WINDOWS =
  'Команды для окна cmd, где вместо B: start /wait "" "C:\\Program Files\\1cv8\\ВЕРСИЯ\\bin\\1cv8.exe"\nСначала создайте папку: mkdir C:\\proba\nВ конец каждой команды с B добавьте /DisableStartupDialogs /DisableStartupMessages\nБаза на сервере: /S "сервер\\база" вместо /F. Вход: /N "имя" /P "пароль"\nКод возврата сразу после команды: echo %ERRORLEVEL%\nКонфигуратор закройте. Команды для Windows мы не запускали, пробовали на Linux\n\n';
