// Text put into HTML: escaping and links between pages of the site.
import path from "node:path";

import MarkdownIt from "markdown-it";

const { utils } = new MarkdownIt();

export function escapeHtml(text: string): string {
  return utils.escapeHtml(text);
}

/** The address of `target` as a link on the page `output`. */
export function relativeTo(output: string, target: string): string {
  return path.posix.relative(path.posix.dirname(output), target) || path.posix.basename(target);
}
