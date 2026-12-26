// CommonMark fence delimiters in a document, list item or block quote.
// Only delimiters and fenced contents are skipped, not all indented lines.
const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/u;
const QUOTE = /^ {0,3}>[ \t]?/u;
const LIST = /^ {0,3}(?:[-+*]|(\d{1,9})[.)]) {1,4}(?=\S)/u;
const TAB_WIDTH = 4;
const ATX_HEADING = /^ {0,3}#{1,6}(?: |$)/u;
const SETEXT = /^ {0,3}(?:=+|-+) *$/u;
const THEMATIC = /^ {0,3}(?:(?:- *){3,}|(?:\* *){3,}|(?:_ *){3,})$/u;

type Container = number | "quote";

interface Context {
  content: string;
  containers: Container[];
}

function strip(line: string, container: Container): string | undefined {
  if (container === "quote") {
    const marker = QUOTE.exec(line)?.[0];
    return marker === undefined ? undefined : line.slice(marker.length);
  }
  if (line.trim() === "") return "";
  return line.startsWith(" ".repeat(container)) ? line.slice(container) : undefined;
}

function opening(line: string, paragraph: boolean): Container | undefined {
  if (QUOTE.test(line)) return "quote";
  if (THEMATIC.test(line)) return undefined;
  const marker = LIST.exec(line);
  const number = marker?.[1];
  if (paragraph && number !== undefined && Number(number) !== 1) return undefined;
  return marker?.[0].length;
}

function expandTabs(line: string): string {
  let expanded = "";
  for (const character of line) {
    expanded +=
      character === "\t" ? " ".repeat(TAB_WIDTH - (expanded.length % TAB_WIDTH)) : character;
  }
  return expanded;
}

function isParagraph(line: string, continuation: boolean): boolean {
  return (
    line.trim() !== "" &&
    (continuation || !line.startsWith(" ".repeat(TAB_WIDTH))) &&
    !ATX_HEADING.test(line) &&
    !(continuation && SETEXT.test(line)) &&
    !THEMATIC.test(line)
  );
}

function closes(marker: string | undefined, rest: string, fence: string): boolean {
  return (
    marker !== undefined &&
    marker.startsWith(fence.charAt(0)) &&
    marker.length >= fence.length &&
    rest.trim() === ""
  );
}

function delimiter(line: string, fence: string | undefined): string | undefined {
  const match = FENCE.exec(line);
  const marker = match?.[1];
  const rest = match?.[2] ?? "";
  if (fence !== undefined) return closes(marker, rest, fence) ? undefined : fence;
  // A backtick fence info string cannot contain a backtick.
  return marker?.startsWith("`") && rest.includes("`") ? undefined : marker;
}

function existingContext(line: string, containers: readonly Container[]): Context {
  let content = expandTabs(line.replace(/\r$/u, ""));
  const active: Container[] = [];
  for (const container of containers) {
    const remaining = strip(content, container);
    if (remaining === undefined) break;
    active.push(container);
    content = remaining;
  }
  return { content, containers: active };
}

function extendContext(context: Context, paragraph: boolean): Context {
  let content = context.content;
  const containers = [...context.containers];
  let container = opening(content, paragraph);
  while (container !== undefined) {
    containers.push(container);
    content =
      container === "quote" ? (strip(content, container) ?? content) : content.slice(container);
    container = opening(content, false);
  }
  return { content, containers };
}

/** One scan per document; a fence ends when its containing list item or quote ends. */
export function fenceScanner(): (line: string) => boolean {
  let containers: Container[] = [];
  let fence: string | undefined;
  let paragraph = false;
  return (line) => {
    let context = existingContext(line, containers);
    if (context.containers.length !== containers.length) {
      fence = undefined;
      paragraph = false;
    }
    if (fence === undefined) context = extendContext(context, paragraph);
    const continuation = paragraph && context.containers.length === containers.length;
    containers = context.containers;
    const inside = fence !== undefined;
    fence = delimiter(context.content, fence);
    const inCode = inside || fence !== undefined;
    paragraph = !inCode && isParagraph(context.content, continuation);
    return inCode;
  };
}
