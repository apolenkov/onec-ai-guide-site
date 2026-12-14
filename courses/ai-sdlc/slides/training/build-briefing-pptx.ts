import pptxgen from "pptxgenjs";
import { parseDocument, DomUtils } from "htmlparser2";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fillData } from "../data-tokens.ts";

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

type TextRun = {
  text: string;
  options?: {
    bold?: boolean;
    color?: string;
    hyperlink?: { url: string };
    underline?: { color?: string };
  };
};

type TableCell = {
  text: string | Array<{ text: string; options?: TextRun["options"] }>;
  options?: {
    bold?: boolean;
    color?: string;
    fill?: { color: string };
    fontFace?: string;
    fontSize?: number;
    margin?: number[];
    valign?: string;
  };
};

function hasClass(
  element: { attribs: Record<string, string> },
  className: string,
): boolean {
  return element.attribs.class?.split(/\s+/).includes(className) ?? false;
}

function directElement(
  parent: {
    children: Array<{
      type: string;
      name?: string;
      attribs?: Record<string, string>;
    }>;
  },
  name: string,
): (typeof parent.children)[number] | undefined {
  return parent.children.find(
    (child) => child.type === "tag" && child.name === name,
  );
}

function directElements(
  parent: {
    children: Array<{
      type: string;
      name?: string;
      attribs?: Record<string, string>;
    }>;
  },
  name: string,
): Array<(typeof parent.children)[number]> {
  return parent.children.filter(
    (child) => child.type === "tag" && child.name === name,
  );
}

function richTextRuns(
  node: {
    type: string;
    data?: string;
    name?: string;
    attribs?: Record<string, string>;
    children?: Array<never>;
  },
  inheritedBold = false,
  inheritedHref?: string,
): TextRun[] {
  if (node.type === "text") {
    const text = node.data?.replace(/\s+/g, " ") ?? "";
    return text ? [{ text }] : [];
  }
  if (node.type !== "tag" || !node.children) return [];

  const bold =
    inheritedBold ||
    node.name === "strong" ||
    node.name === "b" ||
    node.name === "th";
  const href =
    node.name === "a" && node.attribs?.href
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

function addTable(
  slide: pptxgen.Slide,
  source: typeof directElement extends (...args: never[]) => infer R
    ? NonNullable<R>
    : never,
  top: number,
): number {
  const rows = DomUtils.findAll(
    (element) => element.name === "tr",
    source.children,
  );
  const tableRows: TableCell[][] = rows.map((row, rowIndex) => {
    const cells = directElements(row, "th").concat(directElements(row, "td"));
    return cells.map((cell) => {
      const runs = richTextRuns(cell as never);
      return {
        text: runs.map((run) => ({ text: run.text, options: run.options })),
        options: {
          bold: cell.name === "th",
          color: cell.name === "th" ? COLORS.forest : COLORS.ink,
          fill: { color: rowIndex % 2 === 0 ? COLORS.ground : COLORS.paper },
          fontFace: "Arial",
          fontSize: 15,
          margin: [3, 7, 3, 7],
          valign: "mid",
        },
      };
    });
  });
  const height = 0.46 + Math.max(0, tableRows.length - 1) * 0.76;
  slide.addTable(tableRows as never, {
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

function estimateHeight(text: string, fontSize: number): number {
  const charactersPerLine = (11.7 * 72) / (fontSize * 0.5);
  const lines = Math.max(1, Math.ceil(text.length / charactersPerLine));
  return (lines * fontSize * 1.11) / 72 + 0.16;
}

function addBodyBlock(
  slide: pptxgen.Slide,
  node: never,
  top: number,
  opening: boolean,
): number {
  const element = node as { name: string; children: never[] };
  if (element.name === "table")
    return addTable(slide, node as never, top) + 0.15;

  if (element.name === "ul" || element.name === "ol") {
    const items = directElements(element as never, "li");
    let currentTop = top;
    items.forEach((item, index) => {
      const runs = richTextRuns(item as never);
      const text = DomUtils.textContent(item as never)
        .replace(/\s+/g, " ")
        .trim();
      const fontSize = hasClass(item as never, "lead") ? 22 : opening ? 18 : 18;
      const height = estimateHeight(text, fontSize);
      slide.addText(runs as never, {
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
        hanging: 4,
      });
      currentTop += height + 0.08;
    });
    return currentTop - top;
  }

  const runs = richTextRuns(node as never);
  const text = DomUtils.textContent(node as never)
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return 0;
  const fontSize = hasClass(element as never, "lead") ? 22 : 18;
  const height = estimateHeight(text, fontSize);
  slide.addText(runs as never, {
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

function addSlide(deck: pptxgen, source: never): void {
  const section = source as {
    attribs: Record<string, string>;
    children: Array<{
      type: string;
      name?: string;
      attribs?: Record<string, string>;
    }>;
  };
  const opening = hasClass(section, "opening");
  const title = section.children.find(
    (child) =>
      child.type === "tag" && (child.name === "h1" || child.name === "h2"),
  );
  if (!title) throw new Error("A briefing slide is missing its heading");

  const deckSlide = deck.addSlide();
  const titleText = DomUtils.textContent(title as never)
    .replace(/\s+/g, " ")
    .trim();
  deckSlide.background = { color: opening ? COLORS.forest : COLORS.paper };

  deckSlide.addText(richTextRuns(title as never) as never, {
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
    if (
      child.type !== "tag" ||
      child === title ||
      hasClass(child as never, "note")
    )
      continue;
    bodyTop += addBodyBlock(deckSlide, child as never, bodyTop, opening);
  }

  const note = section.children.find(
    (child) => child.type === "tag" && hasClass(child as never, "note"),
  );
  if (note) {
    const noteColor = opening ? COLORS.light : COLORS.muted;
    const noteRuns = richTextRuns(note as never).map((run) => ({
      ...run,
      options: { ...(run.options ?? {}), color: noteColor },
    }));
    deckSlide.addText(noteRuns as never, {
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

  const deck = new pptxgen();
  deck.layout = "LAYOUT_WIDE";
  deck.author = "Исследование ИИ и SDLC для команд 1С";
  deck.subject = "Презентация для директора по разработке 1С";
  deck.title = DomUtils.textContent(
    DomUtils.findOne(
      (element) => element.name === "title",
      document.children,
    ) as never,
  );
  deck.lang = "ru-RU";
  sections.forEach((section) => addSlide(deck, section as never));
  await deck.writeFile({ fileName: outputPath, compression: true });
}

await main();
