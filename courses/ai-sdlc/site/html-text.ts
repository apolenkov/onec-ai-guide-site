// Text put into HTML: escaping and links between pages of the site.
import path from "node:path";

const ENTITIES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"]/gu, (sign) => ENTITIES[sign] ?? sign);
}

/** A name of the configuration as HTML: it may go on to the next line before each of its words. */
export function nameHtml(name: string): string {
  return escapeHtml(name).replace(/(?<=\p{Ll})(?=\p{Lu})/gu, "<wbr>");
}

/** The address of `target` as a link on the page `output`. */
export function relativeTo(output: string, target: string): string {
  return path.posix.relative(path.posix.dirname(output), target) || path.posix.basename(target);
}
