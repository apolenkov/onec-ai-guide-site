#!/usr/bin/env node
// Fails when a download and its HTML edition disagree, or when a download is not listed in
// scripts/download-facts.json.
// - A PDF and a PPTX carry the text of their HTML edition: they start with the h1 of its first page,
//   every paragraph, list item, table cell and subheading of the HTML must appear in them, and every
//   line of theirs must appear in the printed part of the HTML. Chapter navigation is left out in
//   both directions.
// - The Title field of a PDF is the h1 or the title of its first page.
// - No download shows, links or names in its metadata what may not be published
//   (courses/ai-sdlc/site/publication-guard.ts).
// - Every download contains the dated facts listed for it: prices, limits and dates.
//   A fact matches only as a whole: a shorter date does not match a longer one.
// Needs pdftotext and pdfinfo (poppler-utils) and unzip on PATH.
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { forbiddenIn } from "../courses/ai-sdlc/site/publication-guard.ts";
import type { HtmlChildNode, HtmlElement, HtmlNode } from "./lib/html.ts";
import { attribute, children, elements, isElement, nodeText, parseDocument } from "./lib/html.ts";
import { isRecord } from "./lib/json.ts";
import { decodeEntities, listFiles, NAVIGATION_CLASSES, normalizeText, ROOT } from "./lib/site.ts";

export interface DownloadEdition {
  readonly html: readonly string[];
  readonly downloads: readonly string[];
  readonly facts: readonly string[];
}

export interface DownloadManifest {
  readonly editions: readonly DownloadEdition[];
  readonly archived: { readonly files: readonly string[] };
}

interface ContentBlock {
  readonly text: string;
  readonly line: number;
  readonly orderedItem: boolean;
}

interface Page {
  readonly file: string;
  readonly source: string;
}

interface EditionContext {
  readonly edition: DownloadEdition;
  readonly pages: readonly Page[];
}

interface CheckResult {
  readonly errors: string[];
  readonly factChecks: number;
  readonly textChecks: number;
  readonly downloads: number;
}

interface DownloadResult {
  readonly errors: readonly string[];
  readonly factChecks: number;
  readonly textChecks: number;
}

interface EditionResult extends DownloadResult {
  readonly downloads: readonly string[];
}

interface DifferenceResult {
  readonly errors: readonly string[];
  readonly checks: number;
}

type Run = (command: string, args: readonly string[]) => string;
type TextExtractor = (run: Run, file: string) => string;
type VisitElement = (element: HtmlElement, parent: HtmlNode) => void;

const MANIFEST_PATH = "scripts/download-facts.json";
const UTF8 = "utf8";
const NEWLINE = "\n";
const NAVIGATION = new Set(NAVIGATION_CLASSES);
const SKIPPED = new Set(["script", "style", "template", "noscript", "nav", "header", "footer"]);
// h1 is left out: in a continuation part it repeats the chapter title with a part marker. The h1 of
// the first page is checked on its own, as the start of the download.
const BLOCKS = new Set([
  "p",
  "li",
  "td",
  "th",
  "dt",
  "dd",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "figcaption",
  "blockquote",
]);
const MISSING_SHOWN = 5;
const MIN_BLOCK_LENGTH = 3;
const TEXT_PREVIEW_LENGTH = 90;
// Numbers of ordered lists come from CSS counters, so the PDF has them and the HTML text does not.
// A number is dropped only from a line that starts an item of an ordered list.
const LIST_NUMBER = /^\d{1,2}\.\s+/;
const MAX_OUTPUT_BYTES = 67_108_864;
const SPACES_AND_HYPHENS = /[\s\u00ad\u2060\-\u2010\u2011]/g;
const CLASS_SEPARATOR = /\s+/;
const PDF_LINE_BREAK = /[\n\f]/;
const PDF_TITLE = /^Title:(.*)$/m;
// Downloads made from the HTML, so their whole text is compared with it.
const FULL_TEXT = new Set([".pdf", ".pptx"]);
const TAG_PATTERN = /<[^>]+>/g;
const OFFICE_PART = /\.(?:xml|rels)$/;
const SLIDE_PART = /^ppt\/slides\/slide\d+\.xml$/;

function escapePattern(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** True when the fact occurs as a whole, not as part of a longer number or word. */
export function containsFact(text: string, fact: string): boolean {
  const escaped = escapePattern(fact);
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "u").test(text);
}

/** Text without spaces, hyphens and case, so line breaks and hyphenation in print do not matter. */
export function squash(text: string): string {
  return normalizeText(text).toLowerCase().replace(SPACES_AND_HYPHENS, "");
}

function isSkippedElement(element: HtmlElement): boolean {
  if (SKIPPED.has(element.tagName) || attribute(element, "hidden") !== undefined) return true;
  const classes = (attribute(element, "class") ?? "").split(CLASS_SEPARATOR);
  return classes.some((name) => NAVIGATION.has(name));
}

interface PrintContext {
  readonly visitElement: VisitElement;
  readonly text: string[];
}

function visitPrintedChild(child: HtmlChildNode, parent: HtmlNode, context: PrintContext): void {
  if (child.nodeName === "#text" && "value" in child) context.text.push(child.value);
  if (!isElement(child) || isSkippedElement(child)) return;
  context.visitElement(child, parent);
  visitPrinted(child, context);
}

function visitPrinted(node: HtmlNode, context: PrintContext): void {
  for (const child of children(node)) visitPrintedChild(child, node, context);
}

/**
 * Walks the printed part of a page: the main content without chapter navigation, hidden and
 * script elements. Calls visitElement(element, parent) for each element; returns the text.
 */
function walkPrinted(html: string, visitElement: VisitElement): string {
  const tree = parseDocument(html);
  const main = [...elements(tree)].find((element) => element.tagName === "main") ?? tree;
  const context: PrintContext = { visitElement, text: [] };
  visitPrinted(main, context);
  return context.text.join(" ");
}

function ignoreVisited(): void {
  return undefined;
}

/** All printed text of a page, h1 included, in page order. */
export function printedText(html: string): string {
  return walkPrinted(html, ignoreVisited);
}

/**
 * Paragraphs, list items, table cells and subheadings of the main content, with line numbers.
 * orderedItem marks items of an ordered list.
 */
export function contentBlocks(html: string): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  walkPrinted(html, (element, parent) => {
    if (!BLOCKS.has(element.tagName)) return;
    const text = normalizeText(nodeText(element));
    const orderedItem = element.tagName === "li" && isElement(parent) && parent.tagName === "ol";
    const line = element.sourceCodeLocation?.startLine ?? 1;
    if (text.length >= MIN_BLOCK_LENGTH) blocks.push({ text, line, orderedItem });
  });
  return blocks;
}

/** The text of the first element with this tag name; empty when the page has none. */
export function firstText(html: string, tagName: string): string {
  const element = [...elements(parseDocument(html))].find((item) => item.tagName === tagName);
  return element === undefined ? "" : normalizeText(nodeText(element));
}

function stringList(value: unknown, label: string): string[] {
  if (!Array.isArray(value)) throw new Error(`${label} must be a list`);
  const items: readonly unknown[] = value;
  return items.map((item) => {
    if (typeof item !== "string") throw new Error(`${label} must contain strings`);
    return item;
  });
}

function parseEdition(value: unknown): DownloadEdition {
  if (!isRecord(value)) throw new Error("download edition must be an object");
  return {
    html: stringList(value.html, "edition.html"),
    downloads: stringList(value.downloads, "edition.downloads"),
    facts: stringList(value.facts, "edition.facts"),
  };
}

export function parseManifest(source: string): DownloadManifest {
  const value: unknown = JSON.parse(source);
  if (!isRecord(value) || !Array.isArray(value.editions) || !isRecord(value.archived)) {
    throw new Error(`${MANIFEST_PATH} must contain editions and archived files`);
  }
  const editions: readonly unknown[] = value.editions;
  return {
    editions: editions.map(parseEdition),
    archived: { files: stringList(value.archived.files, "archived.files") },
  };
}

function createRun(root: string): Run {
  return (command, args) =>
    execFileSync(command, args, { cwd: root, encoding: UTF8, maxBuffer: MAX_OUTPUT_BYTES });
}

function pdfText(run: Run, file: string): string {
  return run("pdftotext", ["-raw", "-enc", "UTF-8", file, "-"]);
}

function pptxText(run: Run, file: string): string {
  const slides = run("unzip", ["-Z1", file])
    .split(NEWLINE)
    .filter((part) => SLIDE_PART.test(part))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  // A slide is XML, not HTML. Runs inside a paragraph are joined without spaces; paragraphs are
  // separated by a newline.
  const xml = slides.map((part) => run("unzip", ["-p", file, part])).join(NEWLINE);
  return decodeEntities(xml.replaceAll("</a:p>", NEWLINE).replace(TAG_PATTERN, ""));
}

const EXTRACTORS: Readonly<Record<string, TextExtractor>> = {
  ".pdf": pdfText,
  ".pptx": pptxText,
};

function rawText(run: Run, file: string): string {
  const extract = EXTRACTORS[path.extname(file)];
  if (extract === undefined) throw new Error(`no text extractor for ${file}`);
  return extract(run, file);
}

// Everything a download tells: for a PDF its text, Info fields, XML metadata and link addresses; for
// an Office file every XML part, with the document properties and link targets.
function publishedText(run: Run, file: string): string {
  if (path.extname(file) === ".pdf") {
    const info = [["-enc", "UTF-8"], ["-meta"], ["-url"]].map((options) =>
      run("pdfinfo", [...options, file]),
    );
    return [pdfText(run, file), ...info].join(NEWLINE);
  }
  // unzip reads "[Content_Types].xml" as a wildcard; that part holds only the list of types.
  const parts = run("unzip", ["-Z1", file])
    .split(NEWLINE)
    .filter((part) => OFFICE_PART.test(part) && !part.startsWith("["));
  return decodeEntities(parts.map((part) => run("unzip", ["-p", file, part])).join(NEWLINE));
}

// A file that cannot be read is named once, by the comparison if it came first.
function leakErrors(run: Run, file: string, known: readonly string[]): string[] {
  try {
    return forbiddenIn(file, publishedText(run, file));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    const unreadable = `${file}: cannot be read: `;
    return known.some((error) => error.startsWith(unreadable)) ? [] : [unreadable + reason];
  }
}

async function loadPages(root: string, edition: DownloadEdition): Promise<Page[]> {
  return Promise.all(
    edition.html.map(async (file) => ({
      file,
      source: await readFile(path.join(root, file), UTF8),
    })),
  );
}

function htmlFactErrors(context: EditionContext): string[] {
  const { edition, pages } = context;
  const htmlText = normalizeText(
    pages.map(({ source }) => nodeText(parseDocument(source))).join(" "),
  );
  return edition.facts
    .filter((fact) => !containsFact(htmlText, fact))
    .map((fact) => `${edition.html.join(" + ")}: no longer contains "${fact}"; update the list`);
}

function downloadFactResult(
  context: EditionContext,
  download: string,
  raw: string,
): { errors: string[]; checks: number } {
  const text = normalizeText(raw);
  const errors = context.edition.facts
    .filter((fact) => !containsFact(text, fact))
    .map((fact) => `${download}: missing "${fact}" from ${context.edition.html[0] ?? ""}`);
  return { errors, checks: context.edition.facts.length };
}

function orderedListItems(pages: readonly Page[]): string[] {
  return pages
    .flatMap(({ source }) => contentBlocks(source))
    .filter((block) => block.orderedItem)
    .map((block) => squash(block.text));
}

function blockMessage(file: string, block: ContentBlock): string {
  return `not in the download: ${file}:${String(block.line)} "${block.text.slice(0, TEXT_PREVIEW_LENGTH)}"`;
}

function sourceBlockResult(
  file: string,
  source: string,
  printed: string,
): { differences: string[]; checks: number } {
  const blocks = contentBlocks(source);
  const differences = blocks
    .filter((block) => !printed.includes(squash(block.text)))
    .map((block) => blockMessage(file, block));
  return { differences, checks: blocks.length };
}

function blockDifferences(
  pages: readonly Page[],
  printed: string,
): { differences: string[]; checks: number } {
  const results = pages.map(({ file, source }) => sourceBlockResult(file, source, printed));
  return {
    differences: results.flatMap((result) => result.differences),
    checks: results.reduce((total, result) => total + result.checks, 0),
  };
}

function normalizedLine(line: string, orderedItems: readonly string[]): string {
  const printedLine = squash(line);
  const unnumbered = squash(line.trim().replace(LIST_NUMBER, ""));
  const ordered =
    unnumbered !== printedLine && orderedItems.some((item) => item.startsWith(unnumbered));
  return ordered ? unnumbered : printedLine;
}

function lineMessage(line: string): string {
  return `not in the HTML: "${normalizeText(line).slice(0, TEXT_PREVIEW_LENGTH)}"`;
}

interface LineResult {
  readonly checked: boolean;
  readonly error: string | null;
}

function checkLine(line: string, html: string, orderedItems: readonly string[]): LineResult {
  const printedLine = normalizedLine(line, orderedItems);
  if (printedLine === "") return { checked: false, error: null };
  return { checked: true, error: html.includes(printedLine) ? null : lineMessage(line) };
}

function lineDifferences(
  raw: string,
  html: string,
  orderedItems: readonly string[],
): { differences: string[]; checks: number } {
  const differences: string[] = [];
  let checks = 0;
  for (const line of raw.split(PDF_LINE_BREAK)) {
    const result = checkLine(line, html, orderedItems);
    if (result.checked) checks += 1;
    if (result.error !== null) differences.push(result.error);
  }
  return { differences, checks };
}

function moreSuffix(count: number): string {
  return count > MISSING_SHOWN ? `\n  … and ${String(count - MISSING_SHOWN)} more` : "";
}

/** The h1 of a chapter stands in the page header, outside the printed article, so it is checked by itself. */
function headingDifferences(heading: string, printed: string): readonly string[] {
  if (heading === "") return ["the first HTML page has no h1"];
  return printed.startsWith(squash(heading)) ? [] : [`does not start with "${heading}"`];
}

function compareText(context: EditionContext, download: string, raw: string): DifferenceResult {
  const printed = squash(raw);
  const heading = firstText(context.pages[0]?.source ?? "", "h1");
  const html = squash(
    [heading, ...context.pages.map(({ source }) => printedText(source))].join(" "),
  );
  const orderedItems = orderedListItems(context.pages);
  const blocks = blockDifferences(context.pages, printed);
  const lines = lineDifferences(raw, html, orderedItems);
  const differences = [
    ...headingDifferences(heading, printed),
    ...blocks.differences,
    ...lines.differences,
  ];
  const checks = 1 + blocks.checks + lines.checks;
  if (differences.length === 0) return { errors: [], checks };
  const shown = differences.slice(0, MISSING_SHOWN).join("\n  ");
  const error = `${download}: text differs from the HTML; reprint or rebuild it\n  ${shown}${moreSuffix(differences.length)}`;
  return { errors: [error], checks };
}

function titleErrors(context: EditionContext, download: string, run: Run): readonly string[] {
  const title = normalizeText(
    PDF_TITLE.exec(run("pdfinfo", ["-enc", "UTF-8", download]))?.[1] ?? "",
  );
  const source = context.pages[0]?.source ?? "";
  if (title !== "" && [firstText(source, "h1"), firstText(source, "title")].includes(title)) {
    return [];
  }
  return [
    `${download}: the Title field is "${title}", not the heading or title of its HTML; reprint it`,
  ];
}

function compareDownload(context: EditionContext, download: string, run: Run): DownloadResult {
  const raw = rawText(run, download);
  const facts = downloadFactResult(context, download, raw);
  const text = FULL_TEXT.has(path.extname(download))
    ? compareText(context, download, raw)
    : { errors: [], checks: 0 };
  const title = download.endsWith(".pdf") ? titleErrors(context, download, run) : [];
  return {
    errors: [...facts.errors, ...text.errors, ...title],
    factChecks: facts.checks,
    textChecks: text.checks,
  };
}

/** A missing or damaged file is an error of that download, not a crash of the whole check. */
function checkDownload(context: EditionContext, download: string, run: Run): DownloadResult {
  try {
    return compareDownload(context, download, run);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { errors: [`${download}: cannot be read: ${reason}`], factChecks: 0, textChecks: 0 };
  }
}

async function checkEdition(
  root: string,
  edition: DownloadEdition,
  run: Run,
): Promise<EditionResult> {
  const context: EditionContext = { edition, pages: await loadPages(root, edition) };
  const results = edition.downloads.map((download) => checkDownload(context, download, run));
  return {
    errors: [...htmlFactErrors(context), ...results.flatMap((result) => result.errors)],
    factChecks: results.reduce((total, result) => total + result.factChecks, 0),
    textChecks: results.reduce((total, result) => total + result.textChecks, 0),
    downloads: edition.downloads,
  };
}

/** Compares every download under root with its HTML edition. */
export async function checkDownloads(root = ROOT): Promise<CheckResult> {
  const manifestSource = await readFile(path.join(root, MANIFEST_PATH), UTF8);
  const manifest = parseManifest(manifestSource);
  const run = createRun(root);
  const results: EditionResult[] = [];
  for (const edition of manifest.editions) {
    results.push(await checkEdition(root, edition, run));
  }
  const resultDownloads = results.flatMap((result) => result.downloads);
  const covered = new Set([...manifest.archived.files, ...resultDownloads]);
  // The guide has no Word edition: a DOCX is always an error, even a listed one.
  const found = await listFiles([".pdf", ".docx", ".pptx"], root);
  const extraErrors = found
    .filter((download) => download.endsWith(".docx") || !covered.has(download))
    .map((download) =>
      download.endsWith(".docx")
        ? `${download}: the guide has no Word edition`
        : `${download}: not listed in ${MANIFEST_PATH}`,
    );
  const compared = [...results.flatMap((result) => result.errors), ...extraErrors];
  const errors = [...compared, ...found.flatMap((download) => leakErrors(run, download, compared))];
  const factChecks = results.reduce((total, result) => total + result.factChecks, 0);
  const textChecks = results.reduce((total, result) => total + result.textChecks, 0);
  return { errors, factChecks, textChecks, downloads: new Set(resultDownloads).size };
}

if (import.meta.main) {
  const { errors, factChecks, textChecks, downloads } = await checkDownloads();
  if (errors.length > 0) {
    console.error(errors.join(NEWLINE));
    process.exit(1);
  }
  console.log(
    `${String(factChecks)} fact checks and ${String(textChecks)} printed-text checks passed across ${String(downloads)} downloads.`,
  );
}
