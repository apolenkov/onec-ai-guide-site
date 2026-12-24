// Code and commands: a fragment of 1C code with changed lines, a terminal window, commands to copy with their answer.

import { highlightBsl } from "../../../bsl-highlight.ts";
import { escapeHtml } from "../../../html-text.ts";
import { pair } from "./pair.ts";

export interface BslCode {
  /** The module the fragment is from. */
  title: string;
  code: string;
  /** Texts of the lines that were added or removed, without indentation. */
  added?: readonly string[];
  removed?: readonly string[];
  /** Texts of the lines to look at, such as a mistake a reviewer points to. */
  marked?: readonly string[];
  /** The AI wrote it: the block takes the frame and the color of the AI. */
  ai?: boolean;
  /** On a phone each line stays one line and the box scrolls, such as a line before and after a change. */
  whole?: boolean;
  /** Closed under its title. */
  folded?: boolean;
}

function lineHtml(line: string, { added = [], removed = [], marked = [] }: BslCode): string {
  const text = line.trimStart();
  const indent = line.slice(0, line.length - text.length);
  const shown = highlightBsl(text);
  if (added.includes(text)) return `${indent}<ins>${shown}</ins>`;
  if (removed.includes(text)) return `${indent}<del>${shown}</del>`;
  if (marked.includes(text))
    return `${indent}<mark>${shown}<span class="hidden-text">: строка с ошибкой</span></mark>`;
  return indent + shown;
}

/** Every named line must be in the code: a changed fragment stops the build instead of losing its mark. */
function checkMarks({ code, title, added = [], removed = [], marked = [] }: BslCode): void {
  const lines = code.split("\n").map((line) => line.trim());
  const lost = [...added, ...removed, ...marked].find((line) => !lines.includes(line));
  if (lost !== undefined) throw new Error(`${title} has no line "${lost}"`);
}

/** The lines of a fragment: no empty lines at its ends and no indentation that all its lines share. */
function linesOf(code: string): string[] {
  const lines = code.split("\n");
  const full = lines.map((line) => line.trim() !== "");
  const kept = lines.slice(full.indexOf(true), full.lastIndexOf(true) + 1);
  const depths = kept
    .filter((line) => line.trim() !== "")
    .map((line) => line.length - line.trimStart().length);
  const shared = Math.min(...depths);
  return kept.map((line) => line.slice(shared));
}

const DEEPEST = 3;

/** A line in its own box: when it wraps, the rest stands to the right of its start. */
function lineBox(line: string, end: string, fragment: BslCode): string {
  const indent = line.slice(0, line.length - line.trimStart().length).replaceAll("\t", "  ");
  const depth = Math.min(Math.floor(indent.length / 2), DEEPEST);
  return `<span class="ln d${String(depth)}">${lineHtml(line, fragment)}${end}</span>`;
}

/** The code scrolls inside its box when a line has no place to end, so the box takes the keyboard too. */
export function bslCode(fragment: BslCode): string {
  checkMarks(fragment);
  const lines = linesOf(fragment.code);
  const shown = lines.map((line, index) =>
    lineBox(line, index === lines.length - 1 ? "" : "\n", fragment),
  );
  const title = escapeHtml(fragment.title);
  const kinds = ["code"];
  if (fragment.ai === true) kinds.push("code-ai");
  if (fragment.whole === true) kinds.push("code-whole");
  const kind = kinds.join(" ");
  const box = `<pre class="bsl" tabindex="0" role="group" aria-label="${title}"><code>${shown.join("")}</code></pre>`;
  return fragment.folded === true
    ? `<details class="${kind}"><summary>${title}</summary>${box}</details>`
    : `<div class="${kind}"><p>${title}</p>${box}</div>`;
}

/** A line of the terminal: a command to type, plain output, a passed or a failed check. */
export type TerminalLine = readonly [kind: "command" | "output" | "ok" | "fail", text: string];

/** A command too long for its box may go on after a slash; the copied text has no marks. A count at the end of an
 * answer stays with its name. */
function lineText(kind: TerminalLine[0], text: string): string {
  const safe = escapeHtml(text);
  return kind === "command"
    ? safe.replaceAll("/", "/<wbr>")
    : safe.replace(/[^ ]+: \d+\.?$/u, '<span class="together">$&</span>');
}

function linesHtml(lines: readonly TerminalLine[]): string {
  return lines
    .map(([kind, text]) => `<span class="${kind}">${lineText(kind, text)}</span>`)
    .join("\n");
}

/** `title` says which program runs in the terminal. */
export function terminal(lines: readonly TerminalLine[], title?: string): string {
  const screen = `<pre class="terminal"><code>${linesHtml(lines)}</code></pre>`;
  return title === undefined
    ? screen
    : `<div class="terminal-window"><p>${escapeHtml(title)}</p>${screen}</div>`;
}

export interface Shell {
  /** PowerShell has its own sign before a command and its own name of the window. */
  powershell?: boolean;
  /** Says over the answer where it comes from. */
  answer?: string;
}

/** Commands to copy. A long one scrolls inside its box, so the box takes the keyboard too. */
export function commandBlock(
  commands: readonly string[],
  { powershell = false }: Shell = {},
): string {
  const [kind, name] = powershell ? ["commands ps", "PowerShell"] : ["commands", "Терминал"];
  const typed = commands
    .map((command) => `<span class="command">${escapeHtml(command)}</span>`)
    .join("\n");
  return `<div class="${kind}" data-copy><p>${name}</p><pre tabindex="0" role="group" aria-label="Команды"><code>${typed}</code></pre></div>`;
}

/** Commands to copy and, next to them, what the terminal answers. The script adds the copy button. */
export function commandRun(lines: readonly TerminalLine[], shell: Shell = {}): string {
  const commands = lines.filter(([kind]) => kind === "command").map(([, text]) => text);
  const answer = lines.filter(([kind]) => kind !== "command");
  return pair(commandBlock(commands, shell), terminal(answer, shell.answer));
}

/** A text to paste that is not 1C code: a path or data; `ai` is for a task to the AI. */
export function pasted(title: string, text: string, { ai = false } = {}): string {
  return copied(
    `<div class="code ${ai ? "code-ai" : "code-plain"}"><p>${escapeHtml(title)}</p><pre><code>${lineText("command", text)}</code></pre></div>`,
  );
}

/** Lets the script put a copy button on a block; the button takes the whole text. */
export function copied(block: string): string {
  return `<div data-copy>${block}</div>`;
}
