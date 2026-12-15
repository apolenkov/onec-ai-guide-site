// Pure checks of local course pages: links, anchors, resources and CSS references.
import { posix, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { asRecord, type Dict, listAt, stringAt } from "../../diagrams/shape.ts";

export interface ProbeLink {
  href: string;
  raw: string;
  target: string;
  download: boolean;
  index: number;
}

interface ProbeResource {
  url: string;
  kind: string;
}

interface ProbeStyle {
  href: string;
  hasSheet: boolean;
}

export interface ProbeData {
  url: string;
  title: string;
  readyState: string;
  ids: string[];
  links: ProbeLink[];
  resources: ProbeResource[];
  styles: ProbeStyle[];
  styleBlocks: string[];
  brokenImages: string[];
}

export interface PageSnapshot {
  page: string;
  probe: ProbeData;
  diagnostics: string[];
}

export interface SiteFacts {
  root: string;
  files: ReadonlySet<string>;
  directories: ReadonlySet<string>;
  cssTexts: ReadonlyMap<string, string>;
  redirects: ReadonlyMap<string, string>;
  ids: ReadonlyMap<string, ReadonlySet<string>>;
}

export interface PageAnalysis {
  page: string;
  errors: string[];
  externalLinks: string[];
}

export interface LinkClassification {
  kind: "external" | "internal" | "invalid";
  href: string;
  path?: string;
  hash?: string;
  reason?: string;
}

const EXTERNAL_ONLY = new Set(["data:", "blob:", "about:"]);
const FONT_EXTENSION = /\.(?:woff2?|ttf|otf|eot)$/iu;
const IMAGE_EXTENSION = /\.(?:png|jpe?g|gif|webp|svg|ico|avif|bmp)$/iu;
const STYLE_EXTENSION = /\.css$/iu;
const CSS_URL = /url\(\s*([^)]*)\)/giu;
const CSS_IMPORT = /@import\s+["']([^"']+)["']/giu;

function boolAt(record: Dict, key: string, where: string): boolean {
  const value = record[key];
  if (typeof value !== "boolean") throw new Error(`${where}: ${key} is not a boolean`);
  return value;
}

function stringList(record: Dict, key: string, where: string): string[] {
  return listAt(record, key, where).map((item, index) => {
    if (typeof item !== "string")
      throw new Error(`${where}: ${key}[${String(index)}] is not a string`);
    return item;
  });
}

function parseLink(value: unknown, where: string): ProbeLink {
  const record = asRecord(value, where);
  return {
    href: stringAt(record, "href", where),
    raw: stringAt(record, "raw", where),
    target: stringAt(record, "target", where),
    download: boolAt(record, "download", where),
    index: numberAt(record, "index", where),
  };
}

function numberAt(record: Dict, key: string, where: string): number {
  const value = record[key];
  if (typeof value !== "number" || !Number.isInteger(value))
    throw new Error(`${where}: ${key} is not an integer`);
  return value;
}

function parseResource(value: unknown, where: string): ProbeResource {
  const record = asRecord(value, where);
  return { url: stringAt(record, "url", where), kind: stringAt(record, "kind", where) };
}

function parseStyle(value: unknown, where: string): ProbeStyle {
  const record = asRecord(value, where);
  return {
    href: stringAt(record, "href", where),
    hasSheet: boolAt(record, "hasSheet", where),
  };
}

/** Checks and types the plain object returned by the browser probe. */
export function parseProbe(value: unknown): ProbeData {
  const record = asRecord(value, "probe");
  return {
    url: stringAt(record, "url", "probe"),
    title: stringAt(record, "title", "probe"),
    readyState: stringAt(record, "readyState", "probe"),
    ids: stringList(record, "ids", "probe"),
    links: listAt(record, "links", "probe").map((item, index) =>
      parseLink(item, `probe.links[${String(index)}]`),
    ),
    resources: listAt(record, "resources", "probe").map((item, index) =>
      parseResource(item, `probe.resources[${String(index)}]`),
    ),
    styles: listAt(record, "styles", "probe").map((item, index) =>
      parseStyle(item, `probe.styles[${String(index)}]`),
    ),
    styleBlocks: stringList(record, "styleBlocks", "probe"),
    brokenImages: stringList(record, "brokenImages", "probe"),
  };
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function parseUrl(value: string): URL | string {
  try {
    return new URL(value);
  } catch (error: unknown) {
    return messageOf(error);
  }
}

function insideRootPath(root: string, absolute: string): string | undefined {
  const fromRoot = relative(resolve(root), resolve(absolute));
  if (fromRoot === ".." || fromRoot.startsWith(`..${sep}`) || posix.isAbsolute(fromRoot))
    return undefined;
  return fromRoot === "" ? "index.html" : fromRoot.split(sep).join("/");
}

function fileUrlPath(href: string, root: string): string | { reason: string } {
  const parsed = parseUrl(href);
  if (typeof parsed === "string") return { reason: parsed };
  if (parsed.protocol !== "file:") return { reason: "not a file URL" };
  parsed.search = "";
  parsed.hash = "";
  let absolute: string;
  try {
    absolute = fileURLToPath(parsed);
  } catch (error: unknown) {
    return { reason: messageOf(error) };
  }
  const path = insideRootPath(root, absolute);
  return path ?? { reason: "outside site" };
}

/** Classifies one resolved href of a page as external, internal or invalid. */
export function classifyHref(href: string, root: string): LinkClassification {
  const url = parseUrl(href);
  if (typeof url === "string") return { kind: "invalid", href, reason: url };
  if (url.protocol !== "file:" || EXTERNAL_ONLY.has(url.protocol))
    return { kind: "external", href };
  if (url.pathname.endsWith("/")) {
    return {
      kind: "invalid",
      href,
      reason: "directory link does not open index.html under file://",
    };
  }
  const path = fileUrlPath(href, root);
  if (typeof path !== "string") return { kind: "invalid", href, reason: path.reason };
  return { kind: "internal", href, path, hash: url.hash };
}

function decodeFragment(hash: string | undefined): string {
  if (!hash || hash.length <= 1) return "";
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return hash.slice(1);
  }
}

function finalPath(path: string, redirects: ReadonlyMap<string, string>): string {
  let current = path;
  const seen = new Set<string>();
  while (redirects.has(current) && !seen.has(current)) {
    seen.add(current);
    current = redirects.get(current) ?? current;
  }
  return current;
}

function isPagePath(path: string, facts: SiteFacts): boolean {
  return facts.ids.has(path);
}

function anchorProblem(
  target: string,
  link: LinkClassification,
  facts: SiteFacts,
): string | undefined {
  if (!link.hash || !isPagePath(target, facts)) return undefined;
  const fragment = decodeFragment(link.hash);
  if (fragment === "" || (facts.ids.get(target)?.has(fragment) ?? false)) return undefined;
  return `missing anchor: ${link.href}`;
}

function checkLinkTarget(link: LinkClassification, facts: SiteFacts): string | undefined {
  const rawPath = link.path ?? "";
  if (facts.directories.has(rawPath)) return `directory link under file://: ${link.href}`;
  const target = finalPath(rawPath, facts.redirects);
  if (!facts.files.has(target)) return `broken link: ${link.href}`;
  return anchorProblem(target, link, facts);
}

function kindFromUrl(url: string, fallback: string): string {
  const path = (() => {
    try {
      return new URL(url).pathname;
    } catch {
      return url;
    }
  })();
  if (STYLE_EXTENSION.test(path)) return "style";
  if (FONT_EXTENSION.test(path)) return "font";
  if (IMAGE_EXTENSION.test(path)) return "image";
  return fallback;
}

function resolveReference(raw: string, baseUrl: string): string | undefined {
  const value = raw.trim();
  if (value === "" || value.startsWith("#") || value.startsWith("data:")) return undefined;
  try {
    return new URL(value, baseUrl).href;
  } catch {
    return undefined;
  }
}

function firstNonEmpty(match: RegExpExecArray): string {
  const raw = match[1] ?? "";
  return raw.trim().replace(/^["']|["']$/gu, "");
}

/** Raw URLs referenced by CSS `url(...)` and `@import` rules. */
export function parseCssReferences(text: string): string[] {
  const urls = Array.from(text.matchAll(CSS_URL), firstNonEmpty).filter((value) => value !== "");
  const imports = Array.from(text.matchAll(CSS_IMPORT), firstNonEmpty).filter(
    (value) => value !== "",
  );
  return [...urls, ...imports];
}

function baseUrlFor(root: string, relativeFile: string): string {
  const absolute = resolve(root, relativeFile);
  return `file://${absolute.split(sep).join("/")}`;
}

interface ResourceContext {
  facts: SiteFacts;
  seenCss: Set<string>;
  errors: Set<string>;
}

function checkCssFile(relativeFile: string, context: ResourceContext): void {
  if (context.seenCss.has(relativeFile)) return;
  context.seenCss.add(relativeFile);
  const text = context.facts.cssTexts.get(relativeFile);
  if (text === undefined) return;
  const base = baseUrlFor(context.facts.root, relativeFile);
  parseCssReferences(text).forEach((raw) => {
    const resolved = resolveReference(raw, base);
    if (resolved !== undefined) checkResourceUrl(resolved, "style", context);
  });
}

function checkFileResource(url: string, fallbackKind: string, context: ResourceContext): void {
  const path = fileUrlPath(url, context.facts.root);
  if (typeof path !== "string") {
    context.errors.add(`resource outside site: ${url}`);
    return;
  }
  const kind = kindFromUrl(url, fallbackKind);
  if (!context.facts.files.has(path)) {
    context.errors.add(`${kind} missing: ${url}`);
    return;
  }
  if (kind === "style") checkCssFile(path, context);
}

function checkResourceUrl(url: string, fallbackKind: string, context: ResourceContext): void {
  const parsed = parseUrl(url);
  if (typeof parsed === "string") {
    context.errors.add(`bad resource URL: ${url} (${parsed})`);
    return;
  }
  if (parsed.protocol !== "file:") {
    if (!EXTERNAL_ONLY.has(parsed.protocol)) context.errors.add(`external resource: ${url}`);
    return;
  }
  checkFileResource(url, fallbackKind, context);
}

function checkLinks(probe: ProbeData, facts: SiteFacts, errors: Set<string>): string[] {
  const externalLinks: string[] = [];
  probe.links.forEach((link) => {
    const classified = classifyHref(link.href, facts.root);
    if (classified.kind === "external") {
      externalLinks.push(classified.href);
      return;
    }
    if (classified.kind === "invalid") {
      errors.add(`bad link: ${link.href} (${classified.reason ?? "invalid URL"})`);
      return;
    }
    const problem = checkLinkTarget(classified, facts);
    if (problem !== undefined) errors.add(problem);
  });
  return externalLinks;
}

function checkPageResources(probe: ProbeData, facts: SiteFacts, errors: Set<string>): void {
  const context: ResourceContext = { facts, seenCss: new Set<string>(), errors };
  probe.resources.forEach((resource) => {
    checkResourceUrl(resource.url, resource.kind, context);
  });
  probe.styles.forEach((style) => {
    if (!style.hasSheet) errors.add(`style not loaded: ${style.href}`);
  });
  probe.styleBlocks.forEach((text) => {
    parseCssReferences(text).forEach((raw) => {
      const resolved = resolveReference(raw, probe.url);
      if (resolved !== undefined) checkResourceUrl(resolved, "style", context);
    });
  });
  probe.brokenImages.forEach((src) => {
    errors.add(`broken image: ${src}`);
  });
}

/** Checks anchors, internal links and local resources of one loaded page. */
export function analyzePage(snapshot: PageSnapshot, facts: SiteFacts): PageAnalysis {
  const errors = new Set<string>(snapshot.diagnostics);
  if (snapshot.probe.readyState !== "complete")
    errors.add(`page not complete: ${snapshot.page}: ${snapshot.probe.readyState}`);
  const externalLinks = checkLinks(snapshot.probe, facts, errors);
  checkPageResources(snapshot.probe, facts, errors);
  return { page: snapshot.page, errors: [...errors], externalLinks };
}
