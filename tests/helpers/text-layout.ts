// Code that runs in a page: enlarges its text like the settings of a phone do and names what breaks.
// The functions go to the page as their source, so they use only each other and LIMITS.

/**
 * How the text grows: "text" multiplies every font size and leaves the lines set in pixels, as the browser inside
 * an app does; "adjust" is the text size of Chrome on Android; "root" is the font size of the browser settings.
 */
export type TextMode = "text" | "adjust" | "root";

const LIMITS = {
  nameLength: 60,
  /** A line box is higher than its letters: a quarter above them and a quarter below them does not count. */
  spareLine: 0.25,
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
  name: string;
  /** The block that stays on the screen while the page scrolls. */
  floating: Element | undefined;
}

function resetText(elements: readonly HTMLElement[]): void {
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

function multiplyFonts(elements: readonly HTMLElement[], scale: number): void {
  const sizes = elements.map((element) => parseFloat(getComputedStyle(element).fontSize));
  elements.forEach((element, index) => {
    const size = `${String((sizes[index] ?? 0) * scale)}px`;
    if (element.closest("svg") === null) element.style.setProperty("font-size", size, "important");
  });
}

/** Opens every closed block and sets the size of the text; a second call starts from the original sizes. */
function enlargeText(mode: TextMode, scale: number): void {
  const elements = Array.from(document.querySelectorAll<HTMLElement>("body, body *"));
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

/** The lines of the text a reader can see or scroll to inside its block. */
function linesOf(node: Node): Line[] {
  const element = node.parentElement;
  const name = nameOf(node.nodeValue ?? "");
  if (!element?.checkVisibility() || name === "") return [];
  if (element.closest("svg, script, style, .skip-link") !== null) return [];
  const floating = ancestorsOf(element).find((block) =>
    /fixed|sticky/u.test(getComputedStyle(block).position),
  );
  const range = document.createRange();
  range.selectNodeContents(node);
  return Array.from(range.getClientRects(), ({ left, right, top, bottom, height }) => {
    const spare = height * LIMITS.spareLine;
    return { element, name, floating, left, right, top: top + spare, bottom: bottom - spare };
  });
}

function textNodes(): Node[] {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes: Node[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  return nodes;
}

/** A word may break only when it is too long for its line: one shorter than half of the screen is not. */
function isSplit(node: Node, start: number, length: number): boolean {
  const range = document.createRange();
  range.setStart(node, start);
  range.setEnd(node, start + length);
  const boxes = Array.from(range.getClientRects()).filter(({ width }) => width > 0);
  const width = boxes.reduce((sum, box) => sum + box.width, 0);
  const rows = new Set(boxes.map(({ top }) => Math.round(top)));
  return rows.size > 1 && width < document.documentElement.clientWidth / 2;
}

function splitWords(node: Node): string[] {
  if (linesOf(node).length < 2) return [];
  const words = Array.from((node.nodeValue ?? "").matchAll(/[\p{L}\p{N}]{2,}/gu));
  return words
    .filter(({ 0: word, index }) => isSplit(node, index, word.length))
    .map(([word]) => `split: ${word}`);
}

/** The blocks that hide what does not fit into them; a block for screen readers only takes one pixel. */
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

function isCut(line: Line): boolean {
  const scrolls = clippingBlocks(line).some((block) =>
    /auto|scroll/u.test(getComputedStyle(block).overflowX),
  );
  const shown = shownPart(line);
  return !scrolls && (shown.left > line.left + 1 || shown.right < line.right - 1);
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

function smallTargets(): string[] {
  return Array.from(document.querySelectorAll("a, button, summary, select"))
    .filter((target) => target.checkVisibility() && !target.matches(".skip-link"))
    .filter((target) => getComputedStyle(target).display !== "inline")
    .filter((target) => target.getBoundingClientRect().height < LIMITS.target)
    .map((target) => `small: ${nameOf(target.textContent)}`);
}

/** The faults of the page as it stands at its top, as "kind: text". */
function layoutFaults(): string[] {
  const { scrollWidth, clientWidth } = document.documentElement;
  const nodes = textNodes();
  const all = nodes.flatMap(linesOf).filter((line) => line.right - line.left > 1);
  const shown = all.map((line) => ({ ...line, ...shownPart(line) }));
  const lines = shown.filter((line) => line.right - line.left > 1 && line.bottom - line.top > 1);
  const faults = [
    ...(scrollWidth > clientWidth ? [`wide: ${String(scrollWidth)} px`] : []),
    ...lines.filter(isOutside).map(({ name }) => `outside: ${name}`),
    ...all
      .filter((line, index) => lines.includes(shown[index] ?? line) && isCut(line))
      .map(({ name }) => `cut: ${name}`),
    ...nodes.flatMap(splitWords),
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
  common,
  meet,
  linesOf,
  textNodes,
  isSplit,
  splitWords,
  clippingBlocks,
  shownPart,
  isCut,
  isOutside,
  overlaps,
  barFaults,
  smallTargets,
  layoutFaults,
];

/** Adds the functions to a page; call it once after the page has loaded. */
export const LAYOUT_SCRIPT = `const LIMITS = ${JSON.stringify(LIMITS)};\n${FUNCTIONS.map(String).join("\n")}`;

/** The expression that sets the size of the text. */
export function enlarge(mode: TextMode, scale: number): string {
  return `enlargeText(${JSON.stringify(mode)}, ${String(scale)})`;
}

/** The expression that names the faults of the page. */
export const FAULTS = "layoutFaults()";
