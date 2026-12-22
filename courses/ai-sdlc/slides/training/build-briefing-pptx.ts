// Builds training/briefing.pptx, an editable PowerPoint copy of briefing.html with its data marks filled.
import { mkdir, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { DomUtils, ElementType, parseDocument } from "htmlparser2";

import { fillTitles } from "../../site/course-pages.ts";
import { fillData } from "../data-tokens.ts";
import type {
  Presentation,
  Slide,
  TableCell,
  TableRow,
  TextProps,
  TextPropsOptions,
} from "../pptxgen.ts";
import { describeDeck } from "../pptxgen.ts";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const briefingPath = resolve(scriptDirectory, "briefing.html");
const outputPath = resolve(
  scriptDirectory,
  "../../../../.cache/build/standalone/courses/ai-sdlc/slides/training/briefing.pptx",
);
const publicBriefingUrl = "https://apolenkov.github.io/onec-ai-guide-site/training/briefing.html";

const COLORS = {
  forest: "173B30",
  ink: "182E26",
  muted: "40594E",
  paper: "FFFFFF",
  light: "E1EBDF",
  ground: "EDF2EA",
};

const CONTENT_WIDTH = 11.93;
const TABLE_LAYOUT = {
  X: 0.7,
  HEADER_ROW_HEIGHT: 0.46,
  ROW_HEIGHT: 0.76,
  FONT_SIZE: 15,
  CELL_MARGIN_VERTICAL: 3,
  CELL_MARGIN_HORIZONTAL: 7,
  BORDER_WIDTH: 0.5,
};
const TABLE_COLUMNS = { FIRST: 2.14, SECOND: 2.92, THIRD: 3.38, FOURTH: 3.49 };
const TEXT_METRICS = {
  POINTS_PER_INCH: 72,
  // Cyrillic letters of Arial are wider than half the font size.
  AVERAGE_GLYPH_EM: 0.56,
  LINE_SPACING: 1.11,
  ESTIMATE_PADDING: 0.16,
};
const TITLE_LAYOUT = {
  X: 0.7,
  OPENING_WIDTH: 10.8,
  OPENING_HEIGHT: 2,
  CONTENT_HEIGHT: 1.55,
  OPENING_FONT_SIZE: 48,
  CONTENT_FONT_SIZE: 33,
};
const BODY_LAYOUT = {
  X: 0.72,
  WIDTH: 11.7,
  LEAD_FONT_SIZE: 22,
  CONTENT_FONT_SIZE: 18,
  LIST_ITEM_GAP: 0.08,
  BLOCK_GAP: 0.15,
  START_OPENING: 3.03,
  START_LONG_TITLE: 1.83,
  START_NORMAL: 1.5,
  // About as many bold characters fit in one line of a title.
  LONG_TITLE_LENGTH: 42,
};

type HtmlNode = ReturnType<typeof parseDocument>["children"][number];
type HtmlElement = ReturnType<typeof DomUtils.findAll>[number];

interface TextRun {
  text: string;
  options?: {
    bold?: boolean;
    color?: string;
    hyperlink?: { url: string };
    underline?: { color: string };
  };
}

/** A plain tag; `<script>` and `<style>` are elements too, but never slide content. */
function isTag(node: HtmlNode): node is HtmlElement {
  return node.type === ElementType.Tag;
}

function hasClass(element: HtmlElement, className: string): boolean {
  return element.attribs.class?.split(/\s+/).includes(className) ?? false;
}

function directElements(parent: HtmlElement, name: string): HtmlElement[] {
  return parent.children.filter(
    (child): child is HtmlElement => isTag(child) && child.name === name,
  );
}

function plainText(node: HtmlElement): string {
  return DomUtils.textContent(node).replace(/\s+/g, " ").trim();
}

/** The runs of a piece of text: blanks collapse to one; none for an empty text. */
function textRuns(data: string): TextRun[] {
  const text = data.replace(/\s+/g, " ");
  return text ? [{ text }] : [];
}

/** The address of a link, resolved against the public briefing page; the outer link otherwise. */
function linkAddress(node: HtmlElement, inherited?: string): string | undefined {
  return node.name === "a" && node.attribs.href
    ? new URL(node.attribs.href, publicBriefingUrl).href
    : inherited;
}

/** Gives the runs bold and link options when the element is in bold or inside a link. */
function styleRuns(runs: TextRun[], bold: boolean, href?: string): TextRun[] {
  if (!bold && !href) return runs;
  return runs.map((run) => ({
    ...run,
    options: {
      ...(run.options ?? {}),
      ...(bold ? { bold: true } : {}),
      ...(href ? { hyperlink: { url: href }, underline: { color: COLORS.ink } } : {}),
    },
  }));
}

/** The runs of one node: bold from strong/b/th, links resolved against the public briefing page. */
function nodeRuns(node: HtmlNode, inheritedBold: boolean, inheritedHref?: string): TextRun[] {
  if (node.type === ElementType.Text) return textRuns(node.data);
  if (!isTag(node)) return [];

  const bold = inheritedBold || ["strong", "b", "th"].includes(node.name);
  const href = linkAddress(node, inheritedHref);
  const runs = node.children.flatMap((child) => nodeRuns(child, bold, href));
  return styleRuns(runs, bold, href);
}

/** The runs without the blanks at the start of the first run and the end of the last one. */
function trimStart(runs: TextRun[]): TextRun[] {
  const [first, ...rest] = runs;
  if (!first) return [];
  const text = first.text.trimStart();
  return text === "" ? trimStart(rest) : [{ ...first, text }, ...rest];
}

function trimEnd(runs: TextRun[]): TextRun[] {
  const last = runs.at(-1);
  if (!last) return [];
  const text = last.text.trimEnd();
  const rest = runs.slice(0, -1);
  return text === "" ? trimEnd(rest) : [...rest, { ...last, text }];
}

/**
 * Text runs of a block (paragraph, list item, table cell): blanks at its edges are not text,
 * so a page may start the text on a new line or indent it without changing the slide.
 */
export function richTextRuns(node: HtmlNode): TextRun[] {
  return trimEnd(trimStart(nodeRuns(node, false)));
}

function tableCell(cell: HtmlElement, rowIndex: number): TableCell {
  return {
    text: richTextRuns(cell),
    options: {
      bold: cell.name === "th",
      color: cell.name === "th" ? COLORS.forest : COLORS.ink,
      fill: { color: rowIndex % 2 === 0 ? COLORS.ground : COLORS.paper },
      fontFace: "Arial",
      fontSize: TABLE_LAYOUT.FONT_SIZE,
      margin: [
        TABLE_LAYOUT.CELL_MARGIN_VERTICAL,
        TABLE_LAYOUT.CELL_MARGIN_HORIZONTAL,
        TABLE_LAYOUT.CELL_MARGIN_VERTICAL,
        TABLE_LAYOUT.CELL_MARGIN_HORIZONTAL,
      ],
      valign: "middle",
    },
  };
}

function tableRows(source: HtmlElement): TableRow[] {
  const rows = DomUtils.findAll((element) => element.name === "tr", source);
  return rows.map((row, rowIndex) =>
    directElements(row, "th")
      .concat(directElements(row, "td"))
      .map((cell) => tableCell(cell, rowIndex)),
  );
}

function addTable(slide: Slide, source: HtmlElement, top: number): number {
  const rows = tableRows(source);
  const height =
    TABLE_LAYOUT.HEADER_ROW_HEIGHT + Math.max(0, rows.length - 1) * TABLE_LAYOUT.ROW_HEIGHT;
  slide.addTable(rows, {
    x: TABLE_LAYOUT.X,
    y: top,
    w: CONTENT_WIDTH,
    h: height,
    colW: [TABLE_COLUMNS.FIRST, TABLE_COLUMNS.SECOND, TABLE_COLUMNS.THIRD, TABLE_COLUMNS.FOURTH],
    rowH: [
      TABLE_LAYOUT.HEADER_ROW_HEIGHT,
      ...Array.from({ length: Math.max(0, rows.length - 1) }, () => TABLE_LAYOUT.ROW_HEIGHT),
    ],
    fontFace: "Arial",
    fontSize: TABLE_LAYOUT.FONT_SIZE,
    color: COLORS.ink,
    margin: 0,
    border: { type: "solid", color: "D3DED5", pt: TABLE_LAYOUT.BORDER_WIDTH },
    autoPage: false,
  });
  return height;
}

export function estimateHeight(text: string, fontSize: number): number {
  const charactersPerLine =
    (BODY_LAYOUT.WIDTH * TEXT_METRICS.POINTS_PER_INCH) / (fontSize * TEXT_METRICS.AVERAGE_GLYPH_EM);
  const lines = Math.max(1, Math.ceil(text.length / charactersPerLine));
  return (
    (lines * fontSize * TEXT_METRICS.LINE_SPACING) / TEXT_METRICS.POINTS_PER_INCH +
    TEXT_METRICS.ESTIMATE_PADDING
  );
}

/** A body element of a slide: where it starts and whether the slide is the dark opening one. */
interface Block {
  element: HtmlElement;
  top: number;
  opening: boolean;
}

/** A text box of the slide body: its top, height, font size and extra options. */
interface BodyText {
  top: number;
  height: number;
  fontSize: number;
  opening: boolean;
  extra?: TextPropsOptions;
}

function addBodyText(slide: Slide, runs: TextProps[], text: BodyText): void {
  slide.addText(runs, {
    x: BODY_LAYOUT.X,
    y: text.top,
    w: BODY_LAYOUT.WIDTH,
    h: text.height,
    fontFace: "Arial",
    fontSize: text.fontSize,
    color: text.opening ? COLORS.paper : COLORS.ink,
    margin: 0,
    valign: "top",
    lineSpacingMultiple: TEXT_METRICS.LINE_SPACING,
    paraSpaceAfter: 16,
    ...text.extra,
  });
}

function bodyFontSize(element: HtmlElement): number {
  return hasClass(element, "lead") ? BODY_LAYOUT.LEAD_FONT_SIZE : BODY_LAYOUT.CONTENT_FONT_SIZE;
}

/** A list item with its font size and height, and (once placed) its top. */
interface ListEntry {
  item: HtmlElement;
  fontSize: number;
  height: number;
  y: number;
}

/** The items one under another from `top`, 0.08 apart, and where the last one ends. */
function stackItems(top: number, items: HtmlElement[]): { entries: ListEntry[]; end: number } {
  return items.reduce<{ entries: ListEntry[]; end: number }>(
    (stack, item) => {
      const fontSize = bodyFontSize(item);
      const height = estimateHeight(plainText(item), fontSize);
      const entry = { item, fontSize, height, y: stack.end };
      return {
        entries: [...stack.entries, entry],
        end: stack.end + height + BODY_LAYOUT.LIST_ITEM_GAP,
      };
    },
    { entries: [], end: top },
  );
}

function bulletOf(list: HtmlElement, index: number): NonNullable<TextPropsOptions["bullet"]> {
  return list.name === "ol"
    ? { type: "number", numberStartAt: index + 1, indent: 20 }
    : { indent: 20 };
}

/** Bullets or numbers of a list, one box per item, the items one under another. */
function addList(slide: Slide, { element, top, opening }: Block): number {
  const { entries, end } = stackItems(top, directElements(element, "li"));
  entries.forEach(({ item, fontSize, height, y }, index) => {
    const extra = { breakLine: false, bullet: bulletOf(element, index) };
    addBodyText(slide, richTextRuns(item), { top: y, height, fontSize, opening, extra });
  });
  return end - top;
}

function addParagraph(slide: Slide, { element, top, opening }: Block): number {
  const text = plainText(element);
  if (!text) return 0;
  const fontSize = bodyFontSize(element);
  const height = estimateHeight(text, fontSize);
  addBodyText(slide, richTextRuns(element), { top, height, fontSize, opening });
  return height + BODY_LAYOUT.BLOCK_GAP;
}

function addBodyBlock(slide: Slide, block: Block): number {
  if (block.element.name === "table")
    return addTable(slide, block.element, block.top) + BODY_LAYOUT.BLOCK_GAP;
  if (block.element.name === "ul" || block.element.name === "ol") return addList(slide, block);
  return addParagraph(slide, block);
}

/** The heading of a slide: its first h1 or h2. */
function slideTitle(section: HtmlElement): HtmlElement {
  const title = section.children
    .filter(isTag)
    .find((child) => child.name === "h1" || child.name === "h2");
  if (!title) throw new Error("A briefing slide is missing its heading");
  return title;
}

function addTitle(slide: Slide, title: HtmlElement, opening: boolean): void {
  const titleRuns: TextProps[] = richTextRuns(title);
  slide.addText(titleRuns, {
    x: TITLE_LAYOUT.X,
    y: 0.55,
    w: opening ? TITLE_LAYOUT.OPENING_WIDTH : CONTENT_WIDTH,
    h: opening ? TITLE_LAYOUT.OPENING_HEIGHT : TITLE_LAYOUT.CONTENT_HEIGHT,
    fontFace: "Arial",
    fontSize: opening ? TITLE_LAYOUT.OPENING_FONT_SIZE : TITLE_LAYOUT.CONTENT_FONT_SIZE,
    color: opening ? COLORS.paper : COLORS.forest,
    bold: true,
    margin: 0,
    valign: "top",
    breakLine: false,
    lineSpacingMultiple: 1.05,
  });
}

/** Where the body starts under the title: lower on the opening slide and after a long title. */
function bodyStart(opening: boolean, titleText: string): number {
  if (opening) return BODY_LAYOUT.START_OPENING;
  return titleText.length > BODY_LAYOUT.LONG_TITLE_LENGTH
    ? BODY_LAYOUT.START_LONG_TITLE
    : BODY_LAYOUT.START_NORMAL;
}

/** The body blocks of a slide one under another, without the title and the note. */
function addBody(slide: Slide, section: HtmlElement, title: HtmlElement): void {
  const opening = hasClass(section, "opening");
  let top = bodyStart(opening, plainText(title));
  section.children
    .filter(isTag)
    .filter((child) => child !== title && !hasClass(child, "note"))
    .forEach((element) => {
      top += addBodyBlock(slide, { element, top, opening });
    });
}

function addNote(slide: Slide, section: HtmlElement): void {
  const note = section.children.filter(isTag).find((child) => hasClass(child, "note"));
  if (!note) return;
  const noteColor = hasClass(section, "opening") ? COLORS.light : COLORS.muted;
  const noteRuns: TextProps[] = richTextRuns(note).map((run) => ({
    ...run,
    options: { ...(run.options ?? {}), color: noteColor },
  }));
  slide.addText(noteRuns, {
    x: BODY_LAYOUT.X,
    y: 6.65,
    w: BODY_LAYOUT.WIDTH,
    h: 0.5,
    fontFace: "Arial",
    fontSize: 13,
    color: noteColor,
    margin: 0,
    valign: "top",
  });
}

/** The slide masters that carry the background: dark for the opening slide, paper for the others. */
const MASTERS = { opening: "Opening", content: "Content" };

function defineMasters(deck: Presentation): void {
  deck.defineSlideMaster({ title: MASTERS.opening, background: { color: COLORS.forest } });
  deck.defineSlideMaster({ title: MASTERS.content, background: { color: COLORS.paper } });
}

function addSlide(deck: Presentation, section: HtmlElement): void {
  const title = slideTitle(section);
  const opening = hasClass(section, "opening");
  const slide = deck.addSlide({ masterName: opening ? MASTERS.opening : MASTERS.content });
  addTitle(slide, title, opening);
  addBody(slide, section, title);
  addNote(slide, section);
}

/** The deck of one briefing page: a slide for each `section.slide`. */
function createDeck(html: string): Presentation {
  const document = parseDocument(html);
  const sections = DomUtils.findAll(
    (element) => element.name === "section" && hasClass(element, "slide"),
    document.children,
  );
  if (sections.length === 0) throw new Error(`No slide sections found in ${briefingPath}`);
  const title = DomUtils.findOne((element) => element.name === "title", document.children);
  if (!title) throw new Error(`No <title> in ${briefingPath}`);

  const deck = describeDeck(
    {
      layout: "LAYOUT_WIDE",
      author: "Исследование ИИ и SDLC для команд 1С",
      subject: "Презентация для директора по разработке 1С",
      title: DomUtils.textContent(title),
    },
    defineMasters,
  );
  sections.forEach((section) => {
    addSlide(deck, section);
  });
  return deck;
}

async function main(): Promise<void> {
  const deck = createDeck(fillTitles(fillData(await readFile(briefingPath, "utf8"))));
  await mkdir(dirname(outputPath), { recursive: true });
  await deck.writeFile({ fileName: outputPath, compression: true });
}

if (import.meta.main) await main();
