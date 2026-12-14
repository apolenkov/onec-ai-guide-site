import { DomUtils, ElementType, parseDocument } from "htmlparser2";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fillData } from "../data-tokens.ts";
import { PptxGenJS } from "../pptxgen.ts";
import type { Presentation, Slide, TableRow, TextProps } from "../pptxgen.ts";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const briefingPath = resolve(scriptDirectory, "briefing.html");
const outputPath = resolve(scriptDirectory, "briefing.pptx");
const publicBriefingUrl =
  "https://apolenkov.github.io/onec-ai-guide/training/briefing.html";

const COLORS = {
  forest: "173B30",
  ink: "182E26",
  muted: "40594E",
  paper: "FFFFFF",
  light: "E1EBDF",
  ground: "EDF2EA",
};

type HtmlNode = ReturnType<typeof parseDocument>["children"][number];
type HtmlElement = ReturnType<typeof DomUtils.findAll>[number];

type TextRun = {
  text: string;
  options?: {
    bold?: boolean;
    color?: string;
    hyperlink?: { url: string };
    underline?: { color: string };
  };
};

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

/** Text runs of one node: bold from strong/b/th, links resolved against the public briefing page. */
export function richTextRuns(
  node: HtmlNode,
  inheritedBold = false,
  inheritedHref?: string,
): TextRun[] {
  if (node.type === ElementType.Text) {
    const text = node.data.replace(/\s+/g, " ");
    return text ? [{ text }] : [];
  }
  if (!isTag(node)) return [];

  const bold =
    inheritedBold ||
    node.name === "strong" ||
    node.name === "b" ||
    node.name === "th";
  const href =
    node.name === "a" && node.attribs.href
      ? new URL(node.attribs.href, publicBriefingUrl).href
      : inheritedHref;
  const runs = node.children.flatMap((child) =>
    richTextRuns(child, bold, href),
  );
  if (!bold && !href) return runs;

  return runs.map((run) => ({
    ...run,
    options: {
      ...(run.options ?? {}),
      ...(bold ? { bold: true } : {}),
      ...(href
        ? { hyperlink: { url: href }, underline: { color: COLORS.ink } }
        : {}),
    },
  }));
}

function addTable(slide: Slide, source: HtmlElement, top: number): number {
  const rows = DomUtils.findAll((element) => element.name === "tr", source);
  const tableRows: TableRow[] = rows.map((row, rowIndex) => {
    const cells = directElements(row, "th").concat(directElements(row, "td"));
    return cells.map((cell) => ({
      text: richTextRuns(cell),
      options: {
        bold: cell.name === "th",
        color: cell.name === "th" ? COLORS.forest : COLORS.ink,
        fill: { color: rowIndex % 2 === 0 ? COLORS.ground : COLORS.paper },
        fontFace: "Arial",
        fontSize: 15,
        margin: [3, 7, 3, 7],
        valign: "middle",
      },
    }));
  });
  const height = 0.46 + Math.max(0, tableRows.length - 1) * 0.76;
  slide.addTable(tableRows, {
    x: 0.7,
    y: top,
    w: 11.93,
    h: height,
    colW: [2.14, 2.92, 3.38, 3.49],
    rowH: [
      0.46,
      ...Array.from({ length: Math.max(0, tableRows.length - 1) }, () => 0.76),
    ],
    fontFace: "Arial",
    fontSize: 15,
    color: COLORS.ink,
    margin: 0,
    border: { type: "solid", color: "D3DED5", pt: 0.5 },
    autoPage: false,
  });
  return height;
}

export function estimateHeight(text: string, fontSize: number): number {
  const charactersPerLine = (11.7 * 72) / (fontSize * 0.5);
  const lines = Math.max(1, Math.ceil(text.length / charactersPerLine));
  return (lines * fontSize * 1.11) / 72 + 0.16;
}

function addBodyBlock(
  slide: Slide,
  element: HtmlElement,
  top: number,
  opening: boolean,
): number {
  if (element.name === "table") return addTable(slide, element, top) + 0.15;

  if (element.name === "ul" || element.name === "ol") {
    const items = directElements(element, "li");
    let currentTop = top;
    items.forEach((item, index) => {
      const runs: TextProps[] = richTextRuns(item);
      const fontSize = hasClass(item, "lead") ? 22 : 18;
      const height = estimateHeight(plainText(item), fontSize);
      slide.addText(runs, {
        x: 0.72,
        y: currentTop,
        w: 11.7,
        h: height,
        fontFace: "Arial",
        fontSize,
        color: opening ? COLORS.paper : COLORS.ink,
        margin: 0,
        breakLine: false,
        valign: "top",
        lineSpacingMultiple: 1.11,
        paraSpaceAfter: 16,
        bullet:
          element.name === "ol"
            ? { type: "number", numberStartAt: index + 1, indent: 20 }
            : { indent: 20 },
      });
      currentTop += height + 0.08;
    });
    return currentTop - top;
  }

  const runs: TextProps[] = richTextRuns(element);
  const text = plainText(element);
  if (!text) return 0;
  const fontSize = hasClass(element, "lead") ? 22 : 18;
  const height = estimateHeight(text, fontSize);
  slide.addText(runs, {
    x: 0.72,
    y: top,
    w: 11.7,
    h: height,
    fontFace: "Arial",
    fontSize,
    color: opening ? COLORS.paper : COLORS.ink,
    margin: 0,
    valign: "top",
    lineSpacingMultiple: 1.11,
    paraSpaceAfter: 16,
  });
  return height + 0.15;
}

function addSlide(deck: Presentation, section: HtmlElement): void {
  const opening = hasClass(section, "opening");
  const title = section.children
    .filter(isTag)
    .find((child) => child.name === "h1" || child.name === "h2");
  if (!title) throw new Error("A briefing slide is missing its heading");

  const deckSlide = deck.addSlide();
  const titleText = plainText(title);
  deckSlide.background = { color: opening ? COLORS.forest : COLORS.paper };

  const titleRuns: TextProps[] = richTextRuns(title);
  deckSlide.addText(titleRuns, {
    x: 0.7,
    y: 0.55,
    w: opening ? 10.8 : 11.93,
    h: opening ? 2 : 1.55,
    fontFace: "Arial",
    fontSize: opening ? 48 : 33,
    color: opening ? COLORS.paper : COLORS.forest,
    bold: true,
    margin: 0,
    valign: "top",
    breakLine: false,
    lineSpacingMultiple: 1.05,
  });

  let bodyTop = opening ? 3.03 : titleText.length > 62 ? 1.83 : 1.5;
  for (const child of section.children) {
    if (!isTag(child) || child === title || hasClass(child, "note")) continue;
    bodyTop += addBodyBlock(deckSlide, child, bodyTop, opening);
  }

  const note = section.children
    .filter(isTag)
    .find((child) => hasClass(child, "note"));
  if (note) {
    const noteColor = opening ? COLORS.light : COLORS.muted;
    const noteRuns: TextProps[] = richTextRuns(note).map((run) => ({
      ...run,
      options: { ...(run.options ?? {}), color: noteColor },
    }));
    deckSlide.addText(noteRuns, {
      x: 0.72,
      y: 6.65,
      w: 11.7,
      h: 0.5,
      fontFace: "Arial",
      fontSize: 13,
      color: noteColor,
      margin: 0,
      valign: "top",
    });
  }
}

async function main(): Promise<void> {
  const html = fillData(await readFile(briefingPath, "utf8"));
  const document = parseDocument(html);
  const sections = DomUtils.findAll(
    (element) => element.name === "section" && hasClass(element, "slide"),
    document.children,
  );
  if (sections.length === 0)
    throw new Error(`No slide sections found in ${briefingPath}`);
  const title = DomUtils.findOne(
    (element) => element.name === "title",
    document.children,
  );
  if (!title) throw new Error(`No <title> in ${briefingPath}`);

  const deck = new PptxGenJS();
  deck.layout = "LAYOUT_WIDE";
  deck.author = "Исследование ИИ и SDLC для команд 1С";
  deck.subject = "Презентация для директора по разработке 1С";
  deck.title = DomUtils.textContent(title);
  sections.forEach((section) => addSlide(deck, section));
  await deck.writeFile({ fileName: outputPath, compression: true });
}

if (import.meta.main) await main();
