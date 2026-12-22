// Builds the briefing deck and checks its slides and links against briefing.html.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { XMLParser } from "fast-xml-parser";
import { DomUtils, ElementType, parseDocument } from "htmlparser2";
import JSZip from "jszip";

import { isRecord } from "../../../../tools/diagrams/shape.ts";
import { fillTitles } from "../../site/course-pages.ts";
import { fillData } from "../data-tokens.ts";

const root = dirname(fileURLToPath(import.meta.url));
const inputPath = resolve(root, "briefing.html");
const outputPath = resolve(
  root,
  "../../../../.cache/build/standalone/courses/ai-sdlc/slides/training/briefing.pptx",
);
const publicBriefingUrl = "https://apolenkov.github.io/onec-ai-guide-site/training/briefing.html";
const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
});

function parseXml(xml: string): unknown {
  return xmlParser.parse(xml);
}

/** One `section.slide` of the HTML: its text, the text of its note, and the links in it. */
interface Slide {
  opening: boolean;
  text: string[];
  note: string[];
  links: string[];
}

type HtmlNode = ReturnType<typeof parseDocument>["children"][number];
type HtmlElement = ReturnType<typeof DomUtils.findAll>[number];

/** A text of the page and whether it stands in a note. */
interface Piece {
  note: boolean;
  text: string;
}

/** The class names of an element. */
function classNames(element: HtmlElement): string[] {
  return (element.attribs.class ?? "").split(/\s+/);
}

/** The texts under `node` in document order; everything under an element with class `note` is note. */
function pieces(node: HtmlNode, inNote: boolean): Piece[] {
  if (node.type === ElementType.Text) return [{ note: inNote, text: node.data }];
  if (!("children" in node)) return [];
  const noted = inNote || ("attribs" in node && classNames(node).includes("note"));
  return node.children.flatMap((child) => pieces(child, noted));
}

function slideOf(section: HtmlElement): Slide {
  const all = pieces(section, false);
  const links = DomUtils.findAll(
    (node) => node.name === "a" && Boolean(node.attribs.href),
    [section],
  );
  return {
    opening: classNames(section).includes("opening"),
    text: all.filter((piece) => !piece.note).map((piece) => piece.text),
    note: all.filter((piece) => piece.note).map((piece) => piece.text),
    links: links.map((link) => link.attribs.href ?? ""),
  };
}

function parseSlides(html: string): Slide[] {
  const sections = DomUtils.findAll(
    (node) => node.name === "section" && classNames(node).includes("slide"),
    parseDocument(html).children,
  );
  return sections.map(slideOf);
}

/** The items of a list, or the one value as a list. */
function listOf(value: unknown): unknown[] {
  if (!Array.isArray(value)) return [value];
  const items: unknown[] = value;
  return items;
}

/** The values of every element or attribute named `tag` in a parsed XML tree, in document order. */
function collectTagValues(value: unknown, tag: string): unknown[] {
  if (Array.isArray(value)) return value.flatMap((child: unknown) => collectTagValues(child, tag));
  if (!value || typeof value !== "object") return [];
  const entries: [string, unknown][] = Object.entries(value);
  return entries.flatMap(([name, child]) =>
    name === tag ? listOf(child) : collectTagValues(child, tag),
  );
}

/** The `#text` of a parsed XML element, or an empty string. */
function textNode(value: unknown): string {
  if (!isRecord(value)) return "";
  const text = value["#text"];
  return typeof text === "string" ? text : "";
}

function xmlText(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map(xmlText).join("");
  return textNode(value);
}

function words(text: string): string[] {
  return text.toLocaleLowerCase("ru").match(/[\p{L}\p{N}]+/gu) ?? [];
}

/** The words of `expected` all appear in `actual`, in the same order. */
function assertInOrder(expected: string[], actual: string[], slideNumber: number): void {
  let position = 0;
  expected.forEach((word) => {
    const next = actual.indexOf(word, position);
    assert.notEqual(
      next,
      -1,
      `slide ${String(slideNumber)} is missing or reordered the word "${word}"`,
    );
    position = next + 1;
  });
}

/** The HTML slides, and the PowerPoint file the builder writes from them. */
async function buildDeck(): Promise<{ archive: JSZip; sourceSlides: Slide[] }> {
  const sourceSlides = parseSlides(fillTitles(fillData(readFileSync(inputPath, "utf8"))));
  const result = spawnSync(
    process.execPath,
    ["--experimental-strip-types", "build-briefing-pptx.ts"],
    {
      cwd: root,
      encoding: "utf8",
    },
  );
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return { archive: await JSZip.loadAsync(readFileSync(outputPath)), sourceSlides };
}

const { archive, sourceSlides } = await buildDeck();

async function part(path: string): Promise<string> {
  const file = archive.file(path);
  assert(file, `PPTX has no ${path}`);
  return file.async("string");
}

test("builds one editable PowerPoint slide for each HTML section in source order", async () => {
  const presentation = parseXml(await part("ppt/presentation.xml"));
  const slideIds = collectTagValues(presentation, "p:sldId");
  assert.equal(sourceSlides.length, 8);
  assert.equal(slideIds.length, sourceSlides.length);

  await Promise.all(
    sourceSlides.map(async (source, index) => {
      const parsedSlide = parseXml(await part(`ppt/slides/slide${String(index + 1)}.xml`));
      const actualText = collectTagValues(parsedSlide, "a:t").map(xmlText).join(" ");
      assertInOrder(words(source.text.join(" ")), words(actualText), index + 1);
      assertInOrder(words(source.note.join(" ")), words(actualText), index + 1);
    }),
  );
});

test("each slide takes its background from its layout: dark for the opening slide, white for the others", async () => {
  await Promise.all(
    sourceSlides.map(async (source, index) => {
      const number = index + 1;
      assert.ok(
        !(await part(`ppt/slides/slide${String(number)}.xml`)).includes("<p:bg>"),
        `slide ${String(number)}`,
      );
      const rels = await part(`ppt/slides/_rels/slide${String(number)}.xml.rels`);
      const layout = /Target="\.\.\/slideLayouts\/(slideLayout\d+\.xml)"/.exec(rels)?.[1];
      assert.ok(layout, `slide ${String(number)} has no layout`);
      const xml = await part(`ppt/slideLayouts/${layout}`);
      const colour = /<p:bg>.*?srgbClr val="(\w+)"/s.exec(xml)?.[1];
      assert.equal(
        colour,
        source.opening ? "173B30" : "FFFFFF",
        `slide ${String(number)} background`,
      );
    }),
  );
});

/** The address of a hyperlink relationship; none for any other kind. */
function hyperlinkTarget(relation: unknown): string[] {
  if (!isRecord(relation)) return [];
  const type = relation["@_Type"];
  const target = relation["@_Target"];
  return typeof type === "string" && typeof target === "string" && type.endsWith("/hyperlink")
    ? [target]
    : [];
}

/** The hyperlink targets a slide's relationship file lists. */
function linkTargets(rels: unknown): string[] {
  return collectTagValues(rels, "Relationship").flatMap(hyperlinkTarget);
}

test("every source link is clickable and points to the same resolved URL", async () => {
  await Promise.all(
    sourceSlides.map(async (source, index) => {
      const slideNumber = index + 1;
      const slideXml = parseXml(await part(`ppt/slides/slide${String(slideNumber)}.xml`));
      const clickTargets = collectTagValues(slideXml, "a:hlinkClick");
      const rels = parseXml(await part(`ppt/slides/_rels/slide${String(slideNumber)}.xml.rels`));
      const actualLinks = linkTargets(rels);
      const expectedLinks = source.links.map((href) => new URL(href, publicBriefingUrl).href);

      assert.equal(
        clickTargets.length,
        expectedLinks.length,
        `slide ${String(slideNumber)} hyperlink runs differ`,
      );
      assert.deepEqual(
        actualLinks.toSorted(),
        expectedLinks.toSorted(),
        `slide ${String(slideNumber)} hyperlink targets differ`,
      );
    }),
  );
});
