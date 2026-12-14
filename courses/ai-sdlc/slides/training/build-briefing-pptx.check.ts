import test, { before } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Parser } from "htmlparser2";
import { XMLParser } from "fast-xml-parser";
import JSZip from "jszip";
import { fillData } from "../data-tokens.ts";

const root = dirname(fileURLToPath(import.meta.url));
const inputPath = resolve(root, "briefing.html");
const outputPath = resolve(root, "briefing.pptx");
const publicBriefingUrl =
  "https://apolenkov.github.io/onec-ai-guide/training/briefing.html";
const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
});

function parseXml(xml: string): unknown {
  return xmlParser.parse(xml);
}

async function part(path: string): Promise<string> {
  const file = archive.file(path);
  assert(file, `PPTX has no ${path}`);
  return file.async("string");
}

interface Slide {
  text: string[];
  note: string[];
  links: string[];
  inNote: boolean;
}

function parseSlides(html: string): Slide[] {
  const slides: Slide[] = [];
  let current: Slide | undefined;
  const parser = new Parser({
    onopentag(name, attributes) {
      if (
        name === "section" &&
        attributes.class?.split(/\s+/).includes("slide")
      ) {
        current = { text: [], note: [], links: [], inNote: false };
      }
      if (current && attributes.class?.split(/\s+/).includes("note"))
        current.inNote = true;
      if (current && name === "a" && attributes.href)
        current.links.push(attributes.href);
    },
    ontext(text) {
      if (current) current[current.inNote ? "note" : "text"].push(text);
    },
    onclosetag(name) {
      if (name === "p" && current?.inNote) current.inNote = false;
      if (name === "section" && current) {
        slides.push(current);
        current = undefined;
      }
    },
  });
  parser.write(html);
  parser.end();
  return slides;
}

function collectTagValues(
  value: unknown,
  tag: string,
  result: unknown[] = [],
): unknown[] {
  if (Array.isArray(value)) {
    for (const child of value) collectTagValues(child, tag, result);
  } else if (value && typeof value === "object") {
    const entries: [string, unknown][] = Object.entries(value);
    for (const [name, child] of entries) {
      if (name !== tag) collectTagValues(child, tag, result);
      else if (Array.isArray(child)) {
        const items: unknown[] = child;
        result.push(...items);
      } else result.push(child);
    }
  }
  return result;
}

function xmlText(value: unknown): string {
  if (typeof value === "string" || typeof value === "number")
    return String(value);
  if (Array.isArray(value)) return value.map(xmlText).join("");
  if (value && typeof value === "object" && "#text" in value)
    return typeof value["#text"] === "string" ? value["#text"] : "";
  return "";
}

function words(text: string): string[] {
  return text.toLocaleLowerCase("ru").match(/[\p{L}\p{N}]+/gu) ?? [];
}

function assertInOrder(
  expected: string[],
  actual: string[],
  slideNumber: number,
): void {
  let position = 0;
  for (const word of expected) {
    const next = actual.indexOf(word, position);
    assert.notEqual(
      next,
      -1,
      `slide ${slideNumber} is missing or reordered the word "${word}"`,
    );
    position = next + 1;
  }
}

let archive: JSZip;
let sourceSlides: Slide[];

before(async () => {
  sourceSlides = parseSlides(fillData(readFileSync(inputPath, "utf8")));
  const result = spawnSync(
    process.execPath,
    ["--experimental-strip-types", "build-briefing-pptx.ts"],
    {
      cwd: root,
      encoding: "utf8",
    },
  );
  assert.equal(result.status, 0, result.stderr || result.stdout);
  archive = await JSZip.loadAsync(readFileSync(outputPath));
});

test("builds one editable PowerPoint slide for each HTML section in source order", async () => {
  const presentation = parseXml(await part("ppt/presentation.xml"));
  const slideIds = collectTagValues(presentation, "p:sldId");
  assert.equal(sourceSlides.length, 8);
  assert.equal(slideIds.length, sourceSlides.length);

  for (let index = 0; index < sourceSlides.length; index += 1) {
    const source = sourceSlides[index];
    assert(source, `no source slide ${index + 1}`);
    const parsedSlide = parseXml(
      await part(`ppt/slides/slide${index + 1}.xml`),
    );
    const actualText = collectTagValues(parsedSlide, "a:t")
      .map(xmlText)
      .join(" ");
    assertInOrder(words(source.text.join(" ")), words(actualText), index + 1);
    assertInOrder(words(source.note.join(" ")), words(actualText), index + 1);
  }
});

test("every source link is clickable and points to the same resolved URL", async () => {
  for (let index = 0; index < sourceSlides.length; index += 1) {
    const slideNumber = index + 1;
    const source = sourceSlides[index];
    assert(source, `no source slide ${slideNumber}`);
    const slideXml = parseXml(await part(`ppt/slides/slide${slideNumber}.xml`));
    const clickTargets = collectTagValues(slideXml, "a:hlinkClick");
    const relsPath = `ppt/slides/_rels/slide${slideNumber}.xml.rels`;
    const rels = parseXml(await part(relsPath));
    const actualLinks = collectTagValues(rels, "Relationship").flatMap(
      (relation) =>
        relation &&
        typeof relation === "object" &&
        "@_Type" in relation &&
        "@_Target" in relation &&
        typeof relation["@_Type"] === "string" &&
        typeof relation["@_Target"] === "string" &&
        relation["@_Type"].endsWith("/hyperlink")
          ? [relation["@_Target"]]
          : [],
    );
    const expectedLinks = source.links.map(
      (href) => new URL(href, publicBriefingUrl).href,
    );

    assert.equal(
      clickTargets.length,
      expectedLinks.length,
      `slide ${slideNumber} hyperlink runs differ`,
    );
    assert.deepEqual(
      actualLinks.sort(),
      expectedLinks.sort(),
      `slide ${slideNumber} hyperlink targets differ`,
    );
  }
});
