#!/usr/bin/env node
// Fails when an internal link, image or legacy bookmark points to a missing file or fragment.
// A fragment in an HTML file is an id or <a name>; in a Markdown file, a heading or a line of its source view (?plain=1#L10).
// Links to the published site and to files of this repository on GitHub are checked against the
// local files of the same path.
// External links are not checked here; see CONTRIBUTING.md.
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

import type { HtmlElement, HtmlNode } from "./lib/html.ts";
import { attribute, elements, parseDocument, parseHtmlFragment } from "./lib/html.ts";
import { decodeEntities, lineOf, listFiles, REPOSITORY_URL, ROOT, SITE_URL } from "./lib/site.ts";

interface LinkRecord {
  readonly raw: string;
  readonly line: number;
}

interface CheckResult {
  readonly errors: string[];
  readonly checked: number;
  readonly external: number;
  readonly files: number;
}

interface FileResult {
  readonly errors: string[];
  readonly checked: number;
  readonly external: number;
}

interface LinkContext {
  readonly root: string;
  readonly targets: Map<string, Set<string>>;
}

interface ResolvedReference {
  readonly reference: string;
  readonly base: URL;
}

interface TargetCheck {
  readonly context: LinkContext;
  readonly target: string;
  readonly url: URL;
  readonly fragment: string;
}

const LINK_ATTRIBUTES = ["href", "src", "data-bookmark"];
const MARKDOWN_LINK = /!?\[[^\]]*\]\((<[^>\n]+>|[^)\s]+)(?:\s+"[^"]*")?\)/g;
const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;
const BASE = "https://site.invalid/";
const INDEX_FILE = "index.html";
const MARKDOWN = ".md";
const SOURCE_VIEW_SEARCH = "?plain=1";
const TARGET_EXTENSION = /\.(?:html|md)$/;
// GitHub shows a file under blob/ and a directory, with its README.md, under tree/.
const REPOSITORY_FILES = ["blob/main/", "tree/main/"].map((part) => REPOSITORY_URL + part);
const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const HEADING = /^ {0,3}#{1,6}[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/;
// GitHub shows a Markdown file rendered; only its source view (?plain=1) scrolls to a line.
const LINE_ANCHOR = /^L\d+(?:-L\d+)?$/;

function nonEmptyAttribute(element: HtmlElement, name: string): string | null {
  const value = attribute(element, name);
  return value === undefined || value === "" ? null : value;
}

function elementTargets(element: HtmlElement): string[] {
  const id = nonEmptyAttribute(element, "id");
  const anchorName = element.tagName === "a" ? nonEmptyAttribute(element, "name") : null;
  return [id, anchorName].filter((name): name is string => name !== null);
}

/** Fragments a browser scrolls to: any id, and name only on <a>. */
export function fragmentTargets(html: string): Set<string> {
  const targets = [...elements(parseDocument(html))].flatMap(elementTargets);
  return new Set(targets);
}

const TAG = /<\/?[a-z][^>]*>/gi;

/** Tags GitHub drops from a heading. One pass can join leftovers into a new tag, so replace until the text stops changing. */
function withoutTags(text: string): string {
  let plain = text;
  let previous: string;
  do {
    previous = plain;
    plain = plain.replace(TAG, "");
  } while (plain !== previous);
  return plain;
}

/** The anchor GitHub makes from the text of a heading: lower case, punctuation removed, spaces to hyphens. */
function headingSlug(heading: string): string {
  const text = heading
    .replace(/`([^`]+)`/g, (_, code: string) => code.replace(/[<>]/g, ""))
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<(https?:\/\/[^>\s]+)>/gi, "$1");
  return decodeEntities(withoutTags(text))
    .replace(/[`*~]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, "")
    .replaceAll(" ", "-");
}

function addHeadingAnchor(line: string, anchors: Set<string>, seen: Map<string, number>): void {
  const heading = HEADING.exec(line);
  const text = heading?.[1];
  if (text === undefined) return;
  const slug = headingSlug(text);
  const count = seen.get(slug) ?? 0;
  seen.set(slug, count + 1);
  anchors.add(count ? `${slug}-${String(count)}` : slug);
}

function nextFence(line: string, fence: string | null): string | null {
  const match = FENCE.exec(line);
  const marker = match?.[1];
  const rest = match?.[2] ?? "";
  if (fence !== null) {
    const closes =
      marker !== undefined &&
      marker.startsWith(fence.charAt(0)) &&
      marker.length >= fence.length &&
      rest.trim() === "";
    return closes ? null : fence;
  }
  return marker ?? null;
}

/** Anchors GitHub makes for the ATX headings of a Markdown file; a repeated heading gets -1, -2 and so on. */
export function markdownAnchors(markdown: string): Set<string> {
  const anchors = new Set<string>();
  const seen = new Map<string, number>();
  let fence: string | null = null;
  for (const line of markdown.split(/\r?\n/)) {
    const next = nextFence(line, fence);
    if (next !== fence || fence !== null) fence = next;
    else addHeadingAnchor(line, anchors, seen);
  }
  return anchors;
}

function elementLinks(element: HtmlElement): LinkRecord[] {
  const links: LinkRecord[] = [];
  for (const name of LINK_ATTRIBUTES) {
    const raw = attribute(element, name);
    const line = element.sourceCodeLocation?.attrs?.[name]?.startLine;
    if (raw !== undefined && line !== undefined) links.push({ raw, line });
  }
  return links;
}

function htmlLinks(tree: HtmlNode): LinkRecord[] {
  return [...elements(tree)].flatMap(elementLinks);
}

// Blanks examples rather than deleting them, keeping the source positions and line numbers.
function blank(text: string): string {
  return text.replace(/[^\n]/g, " ");
}

function withoutMarkdownCode(text: string): string {
  let fence: string | null = null;
  return text
    .split("\n")
    .map((line) => {
      const next = nextFence(line.replace(/\r$/u, ""), fence);
      const inCode = fence !== null || next !== null;
      fence = next;
      return inCode ? blank(line) : line.replace(/`[^`\n]+`/g, blank);
    })
    .join("\n");
}

const REFERENCE_DEFINITION =
  /^ {0,3}\[([^\]\n]+)\]:[ \t]*(?:\r?\n[ \t]*)?(<[^>\n]+>|[^\s]+)(?:[ \t]+(?:"[^"]*"|'[^']*'|\([^)]*\)))?[ \t\r]*$/gm;
const REFERENCE_USE = /!?\[([^\]\n]+)\](?:\[([^\]\n]*)\])?/g;

function escapedAt(text: string, index: number): boolean {
  const backslashes = /\\+$/u.exec(text.slice(0, index));
  return (backslashes?.[0].length ?? 0) % 2 !== 0;
}

function referenceLabel(label: string): string {
  return label.trim().replace(/\s+/g, " ").toUpperCase().toLowerCase();
}

function markdownDestination(target: string): string {
  return target.startsWith("<") && target.endsWith(">") ? target.slice(1, -1) : target;
}

// Reference definitions use the first matching label, as in Markdown. Unused definitions
// are not rendered links, and a definition itself must not be counted as a shortcut link.
function referenceLinks(text: string): LinkRecord[] {
  const definitions = new Map<string, string>();
  const body = text.replace(
    REFERENCE_DEFINITION,
    (definition: string, label: string, target: string) => {
      const key = referenceLabel(label);
      const destination = markdownDestination(target);
      if (!definitions.has(key)) definitions.set(key, destination);
      return blank(definition);
    },
  );
  const references = body.replace(MARKDOWN_LINK, blank);
  return Array.from(references.matchAll(REFERENCE_USE)).flatMap((match) => {
    const opening = match.index + (match[0].startsWith("!") ? 1 : 0);
    if (escapedAt(references, opening)) return [];
    const label = (match[2] === "" ? match[1] : (match[2] ?? match[1])) ?? "";
    const raw = definitions.get(referenceLabel(label));
    return raw === undefined ? [] : [{ raw: decodeEntities(raw), line: lineOf(text, match.index) }];
  });
}

/** Links in an HTML or Markdown file, with line numbers. */
export function linksIn(file: string, source: string): LinkRecord[] {
  if (!file.endsWith(MARKDOWN)) return htmlLinks(parseDocument(source));
  const text = withoutMarkdownCode(source);
  const links = Array.from(text.matchAll(MARKDOWN_LINK), (match) => ({
    raw: decodeEntities(markdownDestination(match[1] ?? "")),
    line: lineOf(text, match.index),
  }));
  return links.concat(referenceLinks(text), htmlLinks(parseHtmlFragment(text)));
}

function decode(part: string): string | null {
  try {
    return decodeURIComponent(part);
  } catch {
    return null;
  }
}

// A directory opens its index.html on the site; on GitHub, a Markdown link to it shows its README.md.
async function existingFile(
  root: string,
  relativePath: string,
  fromMarkdown = false,
): Promise<string | null> {
  const info = await stat(path.join(root, relativePath)).catch(() => null);
  if (info?.isDirectory()) {
    if (fromMarkdown) {
      const readme = await existingFile(root, path.posix.join(relativePath, "README.md"), false);
      return readme ?? existingFile(root, path.posix.join(relativePath, INDEX_FILE), false);
    }
    return existingFile(root, path.posix.join(relativePath, INDEX_FILE), false);
  }
  return info?.isFile() ? relativePath : null;
}

/** True for a link this script resolves against local files; other schemes and sites are external. */
function isLocal(raw: string): boolean {
  return (
    !EXTERNAL.test(raw) ||
    raw.startsWith(SITE_URL) ||
    REPOSITORY_FILES.some((prefix) => raw.startsWith(prefix))
  );
}

async function targetsOf(context: LinkContext, file: string): Promise<Set<string>> {
  const cached = context.targets.get(file);
  if (cached !== undefined) return cached;
  const source = await readFile(path.join(context.root, file), "utf8");
  const targets = file.endsWith(MARKDOWN) ? markdownAnchors(source) : fragmentTargets(source);
  context.targets.set(file, targets);
  return targets;
}

function resolveSiteReference(file: string, raw: string): ResolvedReference {
  if (raw.startsWith(SITE_URL)) {
    return { reference: raw.slice(SITE_URL.length), base: new URL(BASE) };
  }
  return { reference: raw, base: new URL(file, BASE) };
}

async function checkRepositoryLink(
  root: string,
  raw: string,
  prefix: string,
): Promise<string | null> {
  // GitHub lists any directory, and a line anchor (#L2) of a source view is not a heading, so only the path is checked.
  const { pathname } = new URL(raw.slice(prefix.length), BASE);
  const repositoryPath = decode(pathname);
  if (repositoryPath === null) return "malformed percent-encoding";
  const info = await stat(path.join(root, repositoryPath)).catch(() => null);
  return info ? null : `missing file ${repositoryPath.slice(1)}`;
}

async function checkFragment(input: TargetCheck): Promise<string | null> {
  const { context, target, url, fragment } = input;
  if (
    target.endsWith(MARKDOWN) &&
    url.search === SOURCE_VIEW_SEARCH &&
    LINE_ANCHOR.test(fragment)
  ) {
    return null;
  }
  const targets = await targetsOf(context, target);
  return targets.has(fragment) ? null : `missing fragment #${fragment} in ${target}`;
}

// A Markdown link on GitHub shows a directory's README.md; a link to the published site opens its index.html.
function opensReadmeOnGitHub(file: string, raw: string): boolean {
  return file.endsWith(MARKDOWN) && !raw.startsWith(SITE_URL);
}

async function checkLink(context: LinkContext, file: string, raw: string): Promise<string | null> {
  const repositoryPrefix = REPOSITORY_FILES.find((prefix) => raw.startsWith(prefix));
  if (repositoryPrefix !== undefined) {
    return checkRepositoryLink(context.root, raw, repositoryPrefix);
  }
  if (raw.startsWith("/")) return "root-relative links leave the project site on GitHub Pages";
  const { reference, base } = resolveSiteReference(file, raw);
  const url = new URL(reference, base);
  const pathname = decode(url.pathname);
  const fragment = decode(url.hash.slice(1));
  if (pathname === null || fragment === null) return "malformed percent-encoding";
  const targetPath = pathname.slice(1) || INDEX_FILE;
  const target = await existingFile(context.root, targetPath, opensReadmeOnGitHub(file, raw));
  if (target === null) return `missing file ${targetPath}`;
  if (fragment === "" || !TARGET_EXTENSION.test(target)) return null;
  return checkFragment({ context, target, url, fragment });
}

function isCheckableLink(link: LinkRecord): boolean {
  return link.raw !== "" && link.raw !== "#";
}

interface LinkOutcome {
  readonly link: LinkRecord;
  readonly internal: boolean;
  readonly error: string | null;
}

async function classifyLink(
  context: LinkContext,
  file: string,
  link: LinkRecord,
): Promise<LinkOutcome> {
  if (!isLocal(link.raw)) return { link, internal: false, error: null };
  return { link, internal: true, error: await checkLink(context, file, link.raw) };
}

function outcomeError(file: string, outcome: LinkOutcome): string {
  return `${file}:${String(outcome.link.line)} ${outcome.link.raw}\n  ${outcome.error ?? ""}`;
}

async function checkFile(context: LinkContext, file: string): Promise<FileResult> {
  const source = await readFile(path.join(context.root, file), "utf8");
  const links = linksIn(file, source).filter(isCheckableLink);
  const outcomes = await Promise.all(links.map((link) => classifyLink(context, file, link)));
  const errors = outcomes
    .filter((outcome) => outcome.error !== null)
    .map((outcome) => outcomeError(file, outcome));
  const checked = outcomes.filter((outcome) => outcome.internal).length;
  return { errors, checked, external: outcomes.length - checked };
}

/** Checks every internal link in the HTML and Markdown files under root. */
export async function checkLinks(root = ROOT): Promise<CheckResult> {
  const files = await listFiles([".html", MARKDOWN], root);
  const context: LinkContext = { root, targets: new Map<string, Set<string>>() };
  const results = await Promise.all(files.map((file) => checkFile(context, file)));
  const checked = results.reduce((total, result) => total + result.checked, 0);
  const external = results.reduce((total, result) => total + result.external, 0);
  const errors = results.flatMap((result) => result.errors);
  return { errors, checked, external, files: files.length };
}

if (import.meta.main) {
  const { errors, checked, external, files } = await checkLinks();
  if (errors.length > 0) {
    console.error(errors.join("\n"));
    console.error(
      `\n${String(errors.length)} broken of ${String(checked)} internal links in ${String(files)} files.`,
    );
    process.exit(1);
  }
  console.log(
    `All ${String(checked)} internal links in ${String(files)} files resolve. ${String(external)} external links are not checked here.`,
  );
}
