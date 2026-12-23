// Code and commands: a fragment of 1C code with changed lines, a terminal window, commands to copy with their answer.

import { highlightBsl } from "../../bsl-highlight.ts";
import { escapeHtml } from "../../html-text.ts";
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
}

function lineHtml(line: string, { added = [], removed = [], marked = [] }: BslCode): string {
  const text = line.trimStart();
  const indent = line.slice(0, line.length - text.length);
  const shown = highlightBsl(text);
  if (added.includes(text)) return `${indent}<ins>${shown}</ins>`;
  if (removed.includes(text)) return `${indent}<del>${shown}</del>`;
  if (marked.includes(text)) return `${indent}<mark>${shown}</mark>`;
  return indent + shown;
}

/** Every named line must be in the code: a changed fragment stops the build instead of losing its mark. */
function checkMarks({ code, title, added = [], removed = [], marked = [] }: BslCode): void {
  const lines = code.split("\n").map((line) => line.trim());
  const lost = [...added, ...removed, ...marked].find((line) => !lines.includes(line));
  if (lost !== undefined) throw new Error(`${title} has no line "${lost}"`);
}

/** The code scrolls inside its box when a line has no place to end, so the box takes the keyboard too. */
export function bslCode(fragment: BslCode): string {
  checkMarks(fragment);
  const lines = fragment.code.trim().split("\n");
  return `<div class="code"><p>${escapeHtml(fragment.title)}</p><pre class="bsl" tabindex="0"><code>${lines
    .map((line) => lineHtml(line, fragment))
    .join("\n")}</code></pre></div>`;
}

/** A line of the terminal: a command to type, plain output, a passed or a failed check. */
export type TerminalLine = readonly [kind: "command" | "output" | "ok" | "fail", text: string];

function linesHtml(lines: readonly TerminalLine[]): string {
  return lines.map(([kind, text]) => `<span class="${kind}">${escapeHtml(text)}</span>`).join("\n");
}

export function terminal(lines: readonly TerminalLine[]): string {
  return `<pre class="terminal"><code>${linesHtml(lines)}</code></pre>`;
}

/** Commands to copy and, next to them, what the terminal answers. The script adds the copy button. */
export function commandRun(lines: readonly TerminalLine[]): string {
  const commands = lines.filter(([kind]) => kind === "command");
  const answer = lines.filter(([kind]) => kind !== "command");
  const typed = `<div class="commands" data-copy><p>Терминал</p><pre><code>${linesHtml(commands)}</code></pre></div>`;
  return pair(typed, terminal(answer));
}

/** A text to paste that is not 1C code: a path, data or a task for the AI. */
export function pasted(title: string, text: string): string {
  return copied(
    `<div class="code"><p>${escapeHtml(title)}</p><pre><code>${escapeHtml(text)}</code></pre></div>`,
  );
}

/** Lets the script put a copy button on a block; the button takes the whole text. */
export function copied(block: string): string {
  return `<div data-copy>${block}</div>`;
}
