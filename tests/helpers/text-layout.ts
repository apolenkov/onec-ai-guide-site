// Code that runs in a page: enlarges its text like the settings of a phone do and names what breaks.
// The functions go to the page as their source, so they use only each other and LIMITS.

/**
 * How the text grows: "text" multiplies every font size and leaves the lines set in pixels, as the browser inside
 * an app does; "adjust" is the text size of Chrome on Android; "root" is the font size of the browser settings.
 */
export type TextMode = "text" | "adjust" | "root";

const LIMITS = {
  nameLength: 60,
  /** The box of a line is higher than its letters: these parts above and below them do not count. */
  spareTop: 0.2,
  spareBottom: 0.1,
  /** The bar at the top may take this part of the screen. */
  bar: 0.34,
  target: 24,
  percent: 100,
  adjust: "-webkit-text-size-adjust",
};

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface Line extends Box {
  element: Element;
  /** The nearest block around the text and the size of the letters. */
  block: Element | undefined;
  size: number;
  name: string;
  /** The block that stays on the screen while the page scrolls. */
  floating: Element | undefined;
}

type TextElement = HTMLElement | SVGElement;

function resetText(elements: readonly TextElement[]): void {
  document.querySelectorAll("details").forEach((block) => {
    block.removeAttribute("name");
    block.setAttribute("open", "");
  });
  document.documentElement.style.removeProperty("font-size");
  document.documentElement.style.removeProperty(LIMITS.adjust);
  elements.forEach((element) => {
    element.style.removeProperty("font-size");
  });
}

function multiplyFonts(elements: readonly TextElement[], scale: number): void {
  const sizes = elements.map((element) => parseFloat(getComputedStyle(element).fontSize));
  elements.forEach((element, index) => {
    const size = `${String((sizes[index] ?? 0) * scale)}px`;
    element.style.setProperty("font-size", size, "important");
  });
}

/** Opens every closed block and sets the size of the text; a second call starts from the original sizes. */
function enlargeText(mode: TextMode, scale: number): void {
  const elements = Array.from(document.querySelectorAll<TextElement>("body, body *"));
  resetText(elements);
  const property = { text: "", adjust: LIMITS.adjust, root: "font-size" }[mode];
  if (property === "") multiplyFonts(elements, scale);
  else
    document.documentElement.style.setProperty(
      property,
      `${String(scale * LIMITS.percent)}%`,
      "important",
    );
}

function nameOf(text: string): string {
  return text.replace(/\s+/gu, " ").trim().slice(0, LIMITS.nameLength);
}

function ancestorsOf(element: Element | null): Element[] {
  return element === null || element === document.body
    ? []
    : [element, ...ancestorsOf(element.parentElement)];
}

/** The nearest block around a piece of text. */
function blockOf(element: Element | null): Element | undefined {
  return ancestorsOf(element).find((item) => getComputedStyle(item).display !== "inline");
}

/** Whether a block takes one pixel, so that only a screen reader finds its text. */
function isForScreenReader(block: Element): boolean {
  const { width, height } = block.getBoundingClientRect();
  return width <= 1 && height <= 1 && getComputedStyle(block).overflow !== "visible";
}

function common(one: Box, other: Box): Box {
  return {
    left: Math.max(one.left, other.left),
    right: Math.min(one.right, other.right),
    top: Math.max(one.top, other.top),
    bottom: Math.min(one.bottom, other.bottom),
  };
}

function meet(one: Box, other: Box): boolean {
  const { left, right, top, bottom } = common(one, other);
  return right - left > 2 && bottom - top > 1;
}

/** The lines of a piece of text, without the text that is hidden on purpose. */
function linesOf(node: Node): Line[] {
  const element = node.parentElement;
  const name = nameOf(node.nodeValue ?? "");
  if (!element?.checkVisibility() || name === "") return [];
  const parents = ancestorsOf(element);
  if (element.closest("script, style, .skip-link") || parents.some(isForScreenReader)) return [];
  const floating = parents.find((block) => /fixed|sticky/u.test(getComputedStyle(block).position));
  const own = { element, name, floating, block: blockOf(element) };
  const size = parseFloat(getComputedStyle(element).fontSize);
  const range = document.createRange();
  range.selectNodeContents(node);
  return Array.from(range.getClientRects(), ({ left, right, top, bottom, height }) => ({
    ...own,
    size,
    left,
    right,
    top: top + height * LIMITS.spareTop,
    bottom: bottom - height * LIMITS.spareBottom,
  }));
}

function textNodes(): Node[] {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes: Node[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  return nodes;
}

/** The width a word may take: from the leftmost line of the text to the right edge of its block. */
function lineWidth(element: Element, lines: readonly Line[]): number {
  const block = blockOf(element);
  if (!block) return document.documentElement.clientWidth;
  const edge = parseFloat(getComputedStyle(block).paddingRight);
  return block.getBoundingClientRect().right - edge - Math.min(...lines.map(({ left }) => left));
}

/** Whether letters stand on both sides of a line end without a hyphen: the browser gives a hyphen its own box. */
function isBroken(node: Node, start: number, word: string): boolean {
  const range = document.createRange();
  const boxes = Array.from(word, (_, index) => {
    range.setStart(node, start + index);
    range.setEnd(node, start + index + 1);
    return Array.from(range.getClientRects(), ({ top }) => Math.round(top));
  });
  return boxes.some((tops, index) => {
    const before = boxes[index - 1] ?? tops;
    const letters = /^[\p{L}\p{N}]{2}$/u.test(word.slice(Math.max(index - 1, 0), index + 1));
    return letters && tops.at(-1) !== before.at(-1) && before.length < 2;
  });
}

/** Whether a word is an address or a path; two words joined by a slash are not. */
function isAddress(word: string): boolean {
  if (/:\/\/|[@_]|[a-z]\w*\.\w/iu.test(word)) return true;
  return word.includes("/") && /[a-z]/u.test(word) && !/\p{Script=Cyrillic}/u.test(word);
}

/** The words that break without a hyphen. Addresses and code may break anywhere, and so may a word wider than a line if "long" allows it. */
function brokenWords(node: Node, long: boolean): string[] {
  const parent = node.parentElement;
  const lines = linesOf(node);
  if (!parent || parent.matches("code *, pre *, code, pre") || lines.length < 2) return [];
  const range = document.createRange();
  return Array.from((node.nodeValue ?? "").matchAll(/\S+/gu))
    .filter(({ 0: word, index }) => {
      if (isAddress(word) || !isBroken(node, index, word)) return false;
      range.setStart(node, index);
      range.setEnd(node, index + word.length);
      const boxes = Array.from(range.getClientRects());
      return !long || boxes.reduce((sum, { width }) => sum + width, 0) <= lineWidth(parent, lines);
    })
    .map(([word]) => `split: ${word}`);
}

/** The blocks that hide what does not fit into them, from the inner one to the outer one. */
function clippingBlocks(line: Line): Element[] {
  return ancestorsOf(line.element).filter((block) => {
    const { overflowX, overflowY } = getComputedStyle(block);
    return overflowX !== "visible" || overflowY !== "visible";
  });
}

function shownPart(line: Line): Box {
  return clippingBlocks(line).reduce<Box>(
    (box, block) => common(box, block.getBoundingClientRect()),
    line,
  );
}

/**
 * Whether a block hides a part of the line along one axis. A block that scrolls along this axis shows any part of
 * the line, so the outer blocks are compared with the scrolling block itself.
 */
function isCutAlong(line: Line, axis: "X" | "Y"): boolean {
  const start = axis === "X" ? "left" : "top";
  const end = axis === "X" ? "right" : "bottom";
  let part: Box = line;
  return clippingBlocks(line).some((block) => {
    const box = block.getBoundingClientRect();
    const overflow = getComputedStyle(block)[`overflow${axis}`];
    if (/auto|scroll/u.test(overflow)) part = box;
    return overflow !== "visible" && (box[start] > part[start] + 1 || box[end] < part[end] - 1);
  });
}

/** The lines of one block that stand closer to each other than the size of their letters. */
function tightLines(lines: readonly Line[]): string[] {
  return lines.flatMap((line, index) => {
    const next = lines[index + 1];
    if (next?.block !== line.block || next?.size !== line.size) return [];
    const step = next.top - line.top;
    return step > 2 && step < line.size - 1 ? [`tight: ${line.name}`] : [];
  });
}

function isOutside({ left, right }: Box): boolean {
  return left < -1 || right > document.documentElement.clientWidth + 1;
}

function overlaps(lines: readonly Line[]): string[] {
  const sorted = lines.toSorted((one, other) => one.top - other.top);
  return sorted.flatMap((line, index) => {
    const next = sorted.slice(index + 1);
    const end = next.findIndex((other) => other.top > line.bottom);
    return next
      .slice(0, end < 0 ? undefined : end)
      .filter((other) => other.element !== line.element && other.floating === line.floating)
      .filter((other) => meet(line, other))
      .map((other) => `overlap: ${line.name} | ${other.name}`);
  });
}

function barFaults(lines: readonly Line[]): string[] {
  const bars = new Set(lines.flatMap(({ floating }) => floating ?? []));
  return Array.from(bars).flatMap((bar) => {
    const box = bar.getBoundingClientRect();
    const covered = lines.filter((line) => line.floating !== bar && meet(box, line));
    const high = box.height > innerHeight * LIMITS.bar;
    return [
      ...(high ? [`high bar: ${String(Math.round(box.height))} px`] : []),
      ...covered.map(({ name }) => `covered: ${name}`),
    ];
  });
}

/** Whether a link stands inside a sentence: its height is then the height of the line. */
function isInText(target: Element): boolean {
  const around = blockOf(target.parentElement)?.cloneNode(true);
  if (!(around instanceof Element)) return false;
  around.querySelectorAll("a, button, summary, select, ul, ol, table, p, div").forEach((part) => {
    part.remove();
  });
  return /\p{L}/u.test(around.textContent);
}

function smallTargets(): string[] {
  return Array.from(document.querySelectorAll("a[href], button, summary, select"))
    .filter((target) => target.checkVisibility() && !target.matches(".skip-link"))
    .filter((target) =>
      Array.from(target.getClientRects()).some(({ height }) => height < LIMITS.target),
    )
    .filter((target) => getComputedStyle(target).display !== "inline" || !isInText(target))
    .map((target) => `small: ${nameOf(target.textContent)}`);
}

/** What hides the heading a reader comes to: it must be on the screen and nothing may lie over it. */
function headingFaults(id: string): string[] {
  const target = document.getElementById(id);
  const titles = "h1, h2, h3, h4, summary";
  const heading = target?.matches(titles) ? target : (target?.querySelector(titles) ?? target);
  if (!heading?.checkVisibility()) return [`jump: #${id} is hidden`];
  const lines = textNodes()
    .filter((node) => heading.contains(node))
    .flatMap(linesOf);
  const hidden = lines.some(({ element, left, top, bottom }) => {
    const over = document.elementFromPoint(left + 2, (top + bottom) / 2);
    const free = over !== null && (over.contains(element) || element.contains(over));
    return !free || top < 0 || bottom > innerHeight;
  });
  return hidden ? [`jump: #${id} is covered or off the screen`] : [];
}

/** Goes to a place of the page by its address. If that shows other text, its layout is checked too. */
async function jumpFaults(id: string, long: boolean): Promise<string[]> {
  const count = textNodes().flatMap(linesOf).length;
  history.replaceState(null, "", location.pathname + location.search);
  location.hash = id;
  // The scripts of the page answer the new address in the next task.
  await new Promise((resolve) => setTimeout(resolve));
  await new Promise((resolve) => setTimeout(resolve));
  const found = headingFaults(id);
  scrollTo(0, 0);
  return textNodes().flatMap(linesOf).length === count ? found : [...found, ...layoutFaults(long)];
}

/** The faults of the page as it stands at its top, as "kind: text"; "long" lets a word wider than a line break. */
function layoutFaults(long: boolean): string[] {
  const { scrollWidth, clientWidth } = document.documentElement;
  const nodes = textNodes();
  const all = nodes.flatMap(linesOf).filter((line) => line.right - line.left > 1);
  const shown = all.map((line) => ({ ...line, ...shownPart(line) }));
  const lines = shown.filter((line) => line.right - line.left > 1 && line.bottom - line.top > 1);
  const faults = [
    ...(scrollWidth > clientWidth ? [`wide: ${String(scrollWidth)} px`] : []),
    ...lines.filter(isOutside).map(({ name }) => `outside: ${name}`),
    ...all
      .filter((line) => isCutAlong(line, "X") || isCutAlong(line, "Y"))
      .map(({ name }) => `cut: ${name}`),
    ...nodes.flatMap((node) => brokenWords(node, long)),
    ...tightLines(all),
    ...overlaps(lines),
    ...barFaults(lines),
    ...smallTargets(),
  ];
  return Array.from(new Set(faults));
}

const FUNCTIONS = [
  resetText,
  multiplyFonts,
  enlargeText,
  nameOf,
  ancestorsOf,
  blockOf,
  isForScreenReader,
  common,
  meet,
  linesOf,
  textNodes,
  lineWidth,
  isBroken,
  isAddress,
  brokenWords,
  clippingBlocks,
  shownPart,
  isCutAlong,
  tightLines,
  isOutside,
  overlaps,
  barFaults,
  isInText,
  smallTargets,
  layoutFaults,
  headingFaults,
  jumpFaults,
];

/** Adds the functions to a page; call it once after the page has loaded. */
export const LAYOUT_SCRIPT = `const LIMITS = ${JSON.stringify(LIMITS)};\n${FUNCTIONS.map(String).join("\n")}`;

/** The expression that sets the size of the text. */
export function enlarge(mode: TextMode, scale: number): string {
  return `enlargeText(${JSON.stringify(mode)}, ${String(scale)})`;
}

/** The expression that names the faults of the page; only the largest text may break a word that is wider than a line. */
export function faults(scale: number): string {
  return `layoutFaults(${String(scale >= 2)})`;
}

/** The expression that goes to a place of the page and names what is wrong there. */
export function jump(id: string, scale: number): string {
  return `jumpFaults(${JSON.stringify(id)}, ${String(scale >= 2)})`;
}
