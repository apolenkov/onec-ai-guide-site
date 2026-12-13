#!/usr/bin/env node
// Fails when a download and its HTML edition disagree, or when a download is not listed in
// scripts/download-facts.json.
// - A PDF carries the text of its HTML edition: every paragraph, list item, table cell and
//   subheading of the HTML must appear in the PDF, and every line of the PDF must appear in the
//   printed part of the HTML. Chapter navigation is left out in both directions.
// - DOCX and PPTX are laid out separately, so they must contain the dated facts listed for them:
//   prices, limits and dates. A fact matches only as a whole: "4 декабря" does not match "14 декабря".
// Needs pdftotext (poppler-utils) and unzip on PATH.
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { attribute, elements, nodeText, parseDocument } from "./lib/html.ts";
import { NAVIGATION_CLASSES, ROOT, decodeEntities, listFiles, normalizeText } from "./lib/site.ts";

const NAVIGATION = new Set(NAVIGATION_CLASSES);
const SKIPPED = new Set(["script", "style", "template", "noscript", "nav", "header", "footer"]);
// h1 is left out: in a continuation part it repeats the chapter title with a part marker.
const BLOCKS = new Set(["p", "li", "td", "th", "dt", "dd", "h2", "h3", "h4", "h5", "h6", "figcaption", "blockquote"]);
const MISSING_SHOWN = 5;
// Numbers of ordered lists come from CSS counters, so the PDF has them and the HTML text does not.
// A number is dropped only from a line that starts an item of an ordered list.
const LIST_NUMBER = /^\d{1,2}\.\s+/;

/** True when the fact occurs as a whole, not as part of a longer number or word. */
export function containsFact(text, fact) {
  const escaped = fact.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "u").test(text);
}

/** Text without spaces, hyphens and case, so line breaks and hyphenation in print do not matter. */
export function squash(text) {
  return normalizeText(text).toLowerCase().replace(/[\s\u00ad\-\u2010\u2011]/g, "");
}

/**
 * Walks the printed part of a page: the main content without chapter navigation, hidden and
 * script elements. Calls visitElement(element, parent) for each element; returns the text.
 */
function walkPrinted(html, visitElement) {
  const tree = parseDocument(html);
  const main = [...elements(tree)].find((element) => element.tagName === "main") ?? tree;
  const text = [];
  (function visit(node) {
    for (const child of node.childNodes ?? []) {
      if (child.nodeName === "#text") text.push(child.value);
      if (!child.tagName || SKIPPED.has(child.tagName) || attribute(child, "hidden") !== undefined) continue;
      const classes = (attribute(child, "class") ?? "").split(/\s+/);
      if (classes.some((name) => NAVIGATION.has(name))) continue;
      visitElement(child, node);
      visit(child);
    }
  })(main);
  return text.join(" ");
}

/** All printed text of a page, h1 included, in page order. */
export const printedText = (html) => walkPrinted(html, () => {});

/**
 * Paragraphs, list items, table cells and subheadings of the main content, with line numbers.
 * orderedItem marks items of an ordered list.
 */
export function contentBlocks(html) {
  const blocks = [];
  walkPrinted(html, (element, parent) => {
    if (!BLOCKS.has(element.tagName)) return;
    const text = normalizeText(nodeText(element));
    const orderedItem = element.tagName === "li" && parent.tagName === "ol";
    if (text.length >= 3) blocks.push({ text, line: element.sourceCodeLocation.startLine, orderedItem });
  });
  return blocks;
}

/** Compares every download under root with its HTML edition. */
export async function checkDownloads(root = ROOT) {
  const manifest = JSON.parse(await readFile(path.join(root, "scripts/download-facts.json"), "utf8"));
  const run = (command, args) => execFileSync(command, args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  // Content-stream order, one printed line per line of text.
  const pdfText = (file) => run("pdftotext", ["-raw", "-enc", "UTF-8", file, "-"]);

  function officeText(file, partPattern, paragraphEnd) {
    const parts = run("unzip", ["-Z1", file])
      .split("\n")
      .filter((part) => partPattern.test(part))
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    // Office XML is not HTML. Runs inside a paragraph are joined without spaces; paragraphs are
    // separated by a newline.
    const xml = parts.map((part) => run("unzip", ["-p", file, part])).join("\n");
    return decodeEntities(xml.replaceAll(paragraphEnd, "\n").replace(/<[^>]+>/g, ""));
  }

  const extractors = {
    ".pdf": pdfText,
    ".docx": (file) => officeText(file, /^word\/document\.xml$/, "</w:p>"),
    ".pptx": (file) => officeText(file, /^ppt\/slides\/slide\d+\.xml$/, "</a:p>"),
  };
  const rawText = (file) => {
    const extract = extractors[path.extname(file)];
    if (!extract) throw new Error(`no text extractor for ${file}`);
    return extract(file);
  };

  const errors = [];
  const covered = new Set(manifest.archived.files);
  const compared = new Set();
  let factChecks = 0;
  let textChecks = 0;

  for (const edition of manifest.editions) {
    const pages = await Promise.all(edition.html.map(async (file) => ({ file, source: await readFile(path.join(root, file), "utf8") })));
    const htmlText = normalizeText(pages.map(({ source }) => nodeText(parseDocument(source))).join(" "));
    for (const fact of edition.facts) {
      if (!containsFact(htmlText, fact)) errors.push(`${edition.html.join(" + ")}: no longer contains "${fact}"; update the list`);
    }
    for (const download of edition.downloads) {
      covered.add(download);
      compared.add(download);
      const raw = rawText(download);
      const text = normalizeText(raw);
      for (const fact of edition.facts) {
        factChecks += 1;
        if (!containsFact(text, fact)) errors.push(`${download}: missing "${fact}" from ${edition.html[0]}`);
      }
      if (!download.endsWith(".pdf")) continue;
      const printed = squash(text);
      // What the PDF may contain: the printed text of every part, without chapter navigation.
      const html = squash(pages.map(({ source }) => printedText(source)).join(" "));
      const orderedItems = pages.flatMap(({ source }) => contentBlocks(source)).filter((block) => block.orderedItem).map((block) => squash(block.text));
      const differences = [];
      for (const { file, source } of pages) {
        for (const block of contentBlocks(source)) {
          textChecks += 1;
          if (!printed.includes(squash(block.text))) differences.push(`not in the PDF: ${file}:${block.line} "${block.text.slice(0, 90)}"`);
        }
      }
      for (const line of raw.split(/[\n\f]/)) {
        let printedLine = squash(line);
        const unnumbered = squash(line.trim().replace(LIST_NUMBER, ""));
        if (unnumbered !== printedLine && orderedItems.some((item) => item.startsWith(unnumbered))) printedLine = unnumbered;
        if (!printedLine) continue;
        textChecks += 1;
        if (!html.includes(printedLine)) differences.push(`not in the HTML: "${normalizeText(line).slice(0, 90)}"`);
      }
      if (differences.length) {
        const more = differences.length > MISSING_SHOWN ? `\n  … and ${differences.length - MISSING_SHOWN} more` : "";
        errors.push(`${download}: text differs from the HTML; reprint it\n  ${differences.slice(0, MISSING_SHOWN).join("\n  ")}${more}`);
      }
    }
  }

  for (const download of await listFiles([".pdf", ".docx", ".pptx"], root)) {
    if (!covered.has(download)) errors.push(`${download}: not listed in scripts/download-facts.json`);
  }
  return { errors, factChecks, textChecks, downloads: compared.size };
}

if (import.meta.main) {
  const { errors, factChecks, textChecks, downloads } = await checkDownloads();
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
  }
  console.log(`${factChecks} fact checks and ${textChecks} printed-text checks passed across ${downloads} downloads.`);
}
