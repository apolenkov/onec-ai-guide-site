#!/usr/bin/env node
// Keep this TypeScript entry compatible with the native ESLint parser used by the site.
// Fails when an internal link, image or legacy bookmark points to a missing file or fragment.
// A fragment in an HTML file is an id or <a name>; in a Markdown file, a heading or a line of its source view (?plain=1#L10).
// Links to the published site and to files of this repository on GitHub are checked against the
// local files of the same path.
// External links are not checked here; see CONTRIBUTING.md.
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { attribute, elements, parseDocument, parseHtmlFragment } from "./lib/html.mjs";
import { REPOSITORY_URL, ROOT, SITE_URL, decodeEntities, lineOf, listFiles } from "./lib/site.mjs";

const LINK_ATTRIBUTES = ["href", "src", "data-bookmark"];
const MARKDOWN_LINK = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;
const BASE = "http://site.invalid/";
// GitHub shows a file under blob/ and a directory, with its README.md, under tree/.
const REPOSITORY_FILES = ["blob/main/", "tree/main/"].map((part) => REPOSITORY_URL + part);

/** Fragments a browser scrolls to: any id, and name only on <a>. */
export function fragmentTargets(html) {
  const targets = new Set();
  for (const element of elements(parseDocument(html))) {
    const id = attribute(element, "id");
    if (id) targets.add(id);
    const name = element.tagName === "a" ? attribute(element, "name") : undefined;
    if (name) targets.add(name);
  }
  return targets;
}

const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const HEADING = /^ {0,3}#{1,6}[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/;
// GitHub shows a Markdown file rendered; only its source view (?plain=1) scrolls to a line.
const LINE_ANCHOR = /^L\d+(?:-L\d+)?$/;

/** The anchor GitHub makes from the text of a heading: lower case, punctuation removed, spaces to hyphens. */
function headingSlug(heading) {
  return heading
    .replace(/`([^`]+)`/g, (span, code) => code.replace(/[<>]/g, ""))
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<(https?:\/\/[^>\s]+)>/gi, "$1")
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/&(?:[a-z]+|#\d+|#x[0-9a-f]+);/gi, (entity) => decodeEntities(entity))
    .replace(/[`*~]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, "")
    .replaceAll(" ", "-");
}

/** Anchors GitHub makes for the ATX headings of a Markdown file; a repeated heading gets -1, -2 and so on. */
export function markdownAnchors(markdown) {
  const anchors = new Set();
  const seen = new Map();
  let fence = null;
  for (const line of markdown.split(/\r?\n/)) {
    const [, marker, rest] = FENCE.exec(line) ?? [];
    if (fence) {
      if (marker && marker[0] === fence[0] && marker.length >= fence.length && !rest.trim()) fence = null;
      continue;
    }
    if (marker) {
      fence = marker;
      continue;
    }
    const heading = HEADING.exec(line);
    if (!heading) continue;
    const slug = headingSlug(heading[1]);
    const count = seen.get(slug) ?? 0;
    seen.set(slug, count + 1);
    anchors.add(count ? `${slug}-${count}` : slug);
  }
  return anchors;
}

function htmlLinks(tree) {
  const links = [];
  for (const element of elements(tree)) {
    for (const name of LINK_ATTRIBUTES) {
      const raw = attribute(element, name);
      if (raw !== undefined) links.push({ raw, line: element.sourceCodeLocation.attrs[name].startLine });
    }
  }
  return links;
}

// Blanks out Markdown code so examples are not read as links; newlines stay for line numbers.
function withoutMarkdownCode(text) {
  return text.replace(/```[\s\S]*?```|`[^`\n]+`/g, (code) => code.replace(/[^\n]/g, " "));
}

/** Links in an HTML or Markdown file, with line numbers. */
export function linksIn(file, source) {
  if (!file.endsWith(".md")) return htmlLinks(parseDocument(source));
  const text = withoutMarkdownCode(source);
  const links = Array.from(text.matchAll(MARKDOWN_LINK), (match) => ({
    raw: decodeEntities(match[1]),
    line: lineOf(text, match.index),
  }));
  return links.concat(htmlLinks(parseHtmlFragment(text)));
}

function decode(part) {
  try {
    return decodeURIComponent(part);
  } catch {
    return null;
  }
}

// A directory opens its index.html on the site; on GitHub, a Markdown link to it shows its README.md.
async function existingFile(root, relativePath, fromMarkdown) {
  const info = await stat(path.join(root, relativePath)).catch(() => null);
  if (info?.isDirectory()) {
    const index = await existingFile(root, path.posix.join(relativePath, "index.html"));
    return index ?? (fromMarkdown ? existingFile(root, path.posix.join(relativePath, "README.md")) : null);
  }
  return info?.isFile() ? relativePath : null;
}

/** True for a link this script resolves against local files; other schemes and sites are external. */
function isLocal(raw) {
  return !EXTERNAL.test(raw) || raw.startsWith(SITE_URL) || REPOSITORY_FILES.some((prefix) => raw.startsWith(prefix));
}

/** Checks every internal link in the HTML and Markdown files under root. */
export async function checkLinks(root = ROOT) {
  const targetCache = new Map();
  async function targetsOf(file) {
    if (!targetCache.has(file)) {
      const source = await readFile(path.join(root, file), "utf8");
      targetCache.set(file, file.endsWith(".md") ? markdownAnchors(source) : fragmentTargets(source));
    }
    return targetCache.get(file);
  }

  /** Returns an error message for a broken internal link, or null. */
  async function checkLink(file, raw) {
    let reference = raw;
    let base = new URL(file, BASE);
    const repositoryFiles = REPOSITORY_FILES.find((prefix) => raw.startsWith(prefix));
    if (repositoryFiles) {
      // GitHub lists any directory, and a line anchor (#L2) of a source view is not a heading, so only the path is checked.
      const { pathname } = new URL(raw.slice(repositoryFiles.length), BASE);
      const repositoryPath = decode(pathname);
      if (repositoryPath === null) return "malformed percent-encoding";
      const info = await stat(path.join(root, repositoryPath)).catch(() => null);
      return info ? null : `missing file ${repositoryPath.slice(1)}`;
    }
    if (raw.startsWith(SITE_URL)) {
      reference = raw.slice(SITE_URL.length);
      base = new URL(BASE);
    } else if (raw.startsWith("/")) {
      return "root-relative links leave the project site on GitHub Pages";
    }

    const url = new URL(reference, base);
    const pathname = decode(url.pathname);
    const fragment = decode(url.hash.slice(1));
    if (pathname === null || fragment === null) return "malformed percent-encoding";

    const targetPath = pathname.slice(1) || "index.html";
    const target = await existingFile(root, targetPath, file.endsWith(".md"));
    if (!target) return `missing file ${targetPath}`;
    if (!fragment || !/\.(?:html|md)$/.test(target)) return null;
    if (target.endsWith(".md") && url.search === "?plain=1" && LINE_ANCHOR.test(fragment)) return null;
    return (await targetsOf(target)).has(fragment) ? null : `missing fragment #${fragment} in ${target}`;
  }

  const files = await listFiles([".html", ".md"], root);
  const errors = [];
  let checked = 0;
  let external = 0;
  for (const file of files) {
    const source = await readFile(path.join(root, file), "utf8");
    for (const { raw, line } of linksIn(file, source)) {
      if (!raw || raw === "#") continue;
      if (!isLocal(raw)) {
        external += 1;
        continue;
      }
      checked += 1;
      const error = await checkLink(file, raw);
      if (error) errors.push(`${file}:${line} ${raw}\n  ${error}`);
    }
  }
  return { errors, checked, external, files: files.length };
}

if (import.meta.main) {
  const { errors, checked, external, files } = await checkLinks();
  if (errors.length) {
    console.error(errors.join("\n"));
    console.error(`\n${errors.length} broken of ${checked} internal links in ${files} files.`);
    process.exit(1);
  }
  console.log(`All ${checked} internal links in ${files} files resolve. ${external} external links are not checked here.`);
}
