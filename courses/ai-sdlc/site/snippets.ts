// The parts of pages that are taken from their sources while the site is built: the 1C code of the example and
// the ready prompts of the chapter about tasks for AI. A change of the source changes the pages.
import { readFile } from "node:fs/promises";
import path from "node:path";

import { highlightBsl } from "./bsl-highlight.ts";
import { escapeHtml } from "./html-text.ts";

export interface SnippetSources {
  commonModule: string;
  formModule: string;
  /** The chapter with the four tasks for AI. */
  team: string;
}

export type Snippets = ReadonlyMap<string, string>;

const EXAMPLE = "../../examples/order-address";
const PATHS: Readonly<SnippetSources> = {
  commonModule: `${EXAMPLE}/common-module.bsl`,
  formModule: `${EXAMPLE}/form-module.bsl`,
  team: "docs/team/team.md",
};

/** The pages that use a prompt, by the number of the task in the chapter. */
const PROMPTS = [
  ["requirements", "1"],
  ["code", "2"],
  ["tests", "3"],
  ["review", "4"],
] as const;

/** The lines from the first one that matches `start` to the first one after it that is `end`. */
function blockOf(source: string, start: RegExp, end: string): string {
  const lines = source.replace(/\r/gu, "").split("\n");
  const from = lines.findIndex((line) => start.test(line));
  const length = lines.slice(from).indexOf(end);
  if (from < 0 || length < 0)
    throw new Error(`No block ${start.source} … ${end} in the 1C example`);
  return lines.slice(from, from + length + 1).join("\n");
}

function codeBlock(title: string, code: string): string {
  return `<p class="bsl-name">${title}</p>

<pre class="bsl" tabindex="0"><code>${highlightBsl(code)}</code></pre>`;
}

/** The function of the rule, the call from the form and what of them was checked. */
function exampleHtml({ commonModule, formModule }: SnippetSources): string {
  const rule = blockOf(commonModule, /^Функция НужноПредупреждение\(/u, "КонецФункции");
  const call = blockOf(formModule, /^&НаКлиенте$/u, "КонецПроцедуры");
  return `${codeBlock("Общий модуль: правило", rule)}

${codeBlock("Модуль формы: вызов правила", call)}

<p class="bsl-note">Функцию проверяет тест OneScript (выполняет код 1С без платформы), оба модуля проверяет анализатор кода BSL Language Server; на платформе 1С:Предприятие форму не запускали.</p>`;
}

interface Prompt {
  text: string;
  /** The request of the user the chapter gives the task for, when it quotes one. */
  request: string | undefined;
}

/** The quoted task of the paragraph that starts with the bold number. */
function promptOf(team: string, task: string): Prompt {
  const pattern = new RegExp(`^\\*\\*${task}\\. [^\\n]*?(?:задание|помощника) «([^»]+)»`, "mu");
  const [paragraph = "", text] = pattern.exec(team) ?? [];
  if (text === undefined) throw new Error(`The chapter has no prompt number ${task}`);
  return {
    text: /[.?!]$/u.test(text) ? text : `${text}.`,
    request: /[Пп]росит «([^»]+)»/u.exec(paragraph)?.[1],
  };
}

function promptHtml({ text, request }: Prompt): string {
  const context = request === undefined ? "" : `. Пример для заявки «${escapeHtml(request)}»`;
  return `<figure class="prompt"><figcaption>Готовый промпт, то есть задание для ИИ${context}</figcaption>
<blockquote>${escapeHtml(text)}</blockquote></figure>`;
}

export function snippetsOf(sources: SnippetSources): Snippets {
  return new Map([
    ["bsl", exampleHtml(sources)],
    ...PROMPTS.map(([name, task]): [string, string] => [
      `prompt:${name}`,
      promptHtml(promptOf(sources.team, task)),
    ]),
  ]);
}

export async function readSnippets(root: string): Promise<Snippets> {
  const read = (file: string): Promise<string> => readFile(path.resolve(root, file), "utf8");
  const [commonModule, formModule, team] = await Promise.all([
    read(PATHS.commonModule),
    read(PATHS.formModule),
    read(PATHS.team),
  ]);
  return snippetsOf({ commonModule, formModule, team });
}

const MARK = /<!-- snippet:(\S+) -->/gu;

/** Puts the parts in place of the `<!-- snippet:<name> -->` marks; an unknown name stops the build. */
export function fillSnippets(text: string, snippets: Snippets): string {
  return text.replace(MARK, (_mark, name: string) => {
    const content = snippets.get(name);
    if (content === undefined) throw new Error(`No snippet is described for ${name}`);
    return content;
  });
}
