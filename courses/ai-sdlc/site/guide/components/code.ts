// Code and commands: a fragment of 1C code with changed lines and a terminal window.

import { highlightBsl } from "../../bsl-highlight.ts";
import { escapeHtml } from "../../html-text.ts";

export interface BslCode {
  /** The module the fragment is from. */
  title: string;
  code: string;
  /** Texts of the lines that were added or removed, without indentation. */
  added?: readonly string[];
  removed?: readonly string[];
}

function lineHtml(line: string, { added = [], removed = [] }: BslCode): string {
  const text = highlightBsl(line);
  if (added.includes(line.trim())) return `<ins>${text}</ins>`;
  if (removed.includes(line.trim())) return `<del>${text}</del>`;
  return text;
}

/** Every named line must be in the code: a changed fragment stops the build instead of losing its mark. */
function checkMarks({ code, title, added = [], removed = [] }: BslCode): void {
  const lines = code.split("\n").map((line) => line.trim());
  const lost = [...added, ...removed].find((line) => !lines.includes(line));
  if (lost !== undefined) throw new Error(`${title} has no line "${lost}"`);
}

export function bslCode(fragment: BslCode): string {
  checkMarks(fragment);
  const lines = fragment.code.trim().split("\n");
  return `<div class="code"><p>${escapeHtml(fragment.title)}</p><pre><code>${lines
    .map((line) => lineHtml(line, fragment))
    .join("\n")}</code></pre></div>`;
}

/** A line of the terminal: a command to type, plain output, a passed or a failed check. */
export type TerminalLine = readonly [kind: "command" | "output" | "ok" | "fail", text: string];

export function terminal(lines: readonly TerminalLine[]): string {
  const shown = lines.map(([kind, text]) => `<span class="${kind}">${escapeHtml(text)}</span>`);
  return `<pre class="terminal"><code>${shown.join("\n")}</code></pre>`;
}
