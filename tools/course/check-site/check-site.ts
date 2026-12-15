// Checks a local course site over file:// in headless Chrome: pages, console, assets, links, anchors and history.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { toBrowserJs } from "../../lib/browser.ts";
import {
  analyzePage,
  classifyHref,
  type PageAnalysis,
  type PageSnapshot,
  parseProbe,
  type ProbeData,
  type SiteFacts,
} from "./analysis.ts";
import { openPageDriver, type PageDriver } from "./browser-page.ts";
import { type ChromeOptions, launchChrome } from "./cdp.ts";

const PROBE_SOURCE = join(import.meta.dirname, "probe.browser.ts");
const PROBE_SCRIPT = toBrowserJs(readFileSync(PROBE_SOURCE, "utf8"));
const HTML_PATTERN = /\.html?$/iu;
const CSS_PATTERN = /\.css$/iu;
const SKIPPED_DIRECTORIES = new Set([".git", "node_modules"]);
const EXIT_USAGE = 2;

export interface CheckOptions {
  chrome?: string;
}

export interface SiteReport {
  root: string;
  pages: PageAnalysis[];
  externalLinks: string[];
  errorCount: number;
}

interface TreeListing {
  files: Set<string>;
  directories: Set<string>;
}

interface SiteContext {
  root: string;
  pages: readonly string[];
  pageSet: ReadonlySet<string>;
}

function readTree(root: string): TreeListing {
  const files = new Set<string>();
  const directories = new Set<string>();
  function visit(relativeDir: string): void {
    readdirSync(join(root, relativeDir), { withFileTypes: true }).forEach((entry) => {
      const rel = relativeDir === "" ? entry.name : `${relativeDir}/${entry.name}`;
      if (entry.isDirectory()) {
        if (SKIPPED_DIRECTORIES.has(entry.name)) return;
        directories.add(rel);
        visit(rel);
      } else if (entry.isFile()) {
        files.add(rel);
      }
    });
  }
  visit("");
  return { files, directories };
}

function pageOrder(left: string, right: string): number {
  if (left === "index.html") return -1;
  if (right === "index.html") return 1;
  return left.localeCompare(right);
}

function listHtmlPages(listing: TreeListing): string[] {
  return [...listing.files].filter((file) => HTML_PATTERN.test(file)).toSorted(pageOrder);
}

function pageUrl(root: string, page: string): string {
  return pathToFileURL(join(root, page)).href;
}

function emptyProbe(url: string): ProbeData {
  return {
    url,
    title: "",
    readyState: "complete",
    ids: [],
    links: [],
    resources: [],
    styles: [],
    styleBlocks: [],
    brokenImages: [],
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function finalPagePath(url: string, root: string): string | undefined {
  const classified = classifyHref(url, root);
  return classified.kind === "internal" ? classified.path : undefined;
}

function buildFacts(
  root: string,
  listing: TreeListing,
  snapshots: readonly PageSnapshot[],
): SiteFacts {
  const cssTexts = new Map<string, string>();
  listing.files.forEach((file) => {
    if (CSS_PATTERN.test(file)) cssTexts.set(file, readFileSync(join(root, file), "utf8"));
  });
  const redirects = new Map<string, string>();
  const ids = new Map<string, Set<string>>();
  snapshots.forEach((snapshot) => {
    const final = finalPagePath(snapshot.probe.url, root);
    if (final === undefined) return;
    if (final !== snapshot.page) redirects.set(snapshot.page, final);
    ids.set(final, new Set(snapshot.probe.ids));
  });
  return {
    root,
    files: listing.files,
    directories: listing.directories,
    cssTexts,
    redirects,
    ids,
  };
}

function canClickLink(
  link: ProbeData["links"][number],
  currentFinal: string | undefined,
  context: SiteContext,
): boolean {
  if (link.target !== "" || link.download) return false;
  const classified = classifyHref(link.href, context.root);
  if (classified.kind !== "internal") return false;
  if (!context.pageSet.has(classified.path ?? "")) return false;
  return classified.path !== currentFinal;
}

function fallbackUrl(
  originalUrl: string,
  currentFinal: string | undefined,
  context: SiteContext,
): string {
  const other = context.pages.find((page) => page !== currentFinal);
  if (other !== undefined) return pageUrl(context.root, other);
  const url = new URL(originalUrl);
  url.search = url.search === "" ? "?site-check=1" : `${url.search}&site-check=1`;
  return url.href;
}

async function runHistory(
  driver: PageDriver,
  originalUrl: string,
  action: () => Promise<void>,
): Promise<string[]> {
  const errors: string[] = [];
  driver.clearEvents();
  try {
    await action();
    const forwardUrl = await driver.currentUrl();
    await driver.goBack();
    const backUrl = await driver.currentUrl();
    await driver.goForward();
    const againUrl = await driver.currentUrl();
    if (backUrl !== originalUrl) errors.push(`back navigation failed: ${backUrl}`);
    if (againUrl !== forwardUrl) errors.push(`forward navigation failed: ${againUrl}`);
  } catch (error: unknown) {
    errors.push(`history failed: ${errorMessage(error)}`);
  }
  errors.push(...driver.takeErrors());
  driver.clearEvents();
  return errors;
}

async function testHistory(
  driver: PageDriver,
  probe: ProbeData,
  context: SiteContext,
): Promise<string[]> {
  const currentFinal = finalPagePath(probe.url, context.root);
  const link = probe.links.find((item) => canClickLink(item, currentFinal, context));
  if (link !== undefined) return runHistory(driver, probe.url, () => driver.clickLink(link.index));
  const target = fallbackUrl(probe.url, currentFinal, context);
  return runHistory(driver, probe.url, () => driver.navigate(target));
}

async function visitPage(
  driver: PageDriver,
  page: string,
  context: SiteContext,
): Promise<PageSnapshot> {
  const url = pageUrl(context.root, page);
  driver.clearEvents();
  const diagnostics: string[] = [];
  try {
    await driver.navigate(url);
    const probe = parseProbe(await driver.evaluate(PROBE_SCRIPT));
    diagnostics.push(...driver.takeErrors());
    diagnostics.push(...(await testHistory(driver, probe, context)));
    return { page, probe, diagnostics };
  } catch (error: unknown) {
    diagnostics.push(...driver.takeErrors());
    diagnostics.push(`page failed: ${errorMessage(error)}`);
    return { page, probe: emptyProbe(url), diagnostics };
  }
}

/** Checks every HTML page of a built course site opened from disk with file:// URLs. */
export async function checkSite(
  inputRoot: string,
  options: CheckOptions = {},
): Promise<SiteReport> {
  const root = resolve(inputRoot);
  if (!existsSync(root) || !statSync(root).isDirectory())
    throw new Error(`site folder not found: ${root}`);
  const listing = readTree(root);
  const pages = listHtmlPages(listing);
  if (pages.length === 0) throw new Error(`no HTML pages in ${root}`);
  const chromeOptions: ChromeOptions =
    options.chrome === undefined ? {} : { chrome: options.chrome };
  const session = await launchChrome(chromeOptions);
  try {
    const driver = await openPageDriver(session.client);
    const context: SiteContext = { root, pages, pageSet: new Set(pages) };
    const snapshots: PageSnapshot[] = [];
    for (const page of pages) {
      snapshots.push(await visitPage(driver, page, context));
    }
    const facts = buildFacts(root, listing, snapshots);
    const analysed = snapshots.map((snapshot) => analyzePage(snapshot, facts));
    const externalLinks = [...new Set(analysed.flatMap((item) => item.externalLinks))].toSorted();
    const errorCount = analysed.reduce((total, item) => total + item.errors.length, 0);
    return { root, pages: analysed, externalLinks, errorCount };
  } finally {
    await session.close();
  }
}

function printReport(report: SiteReport): void {
  report.pages.forEach((page) => {
    if (page.errors.length === 0) return;
    console.log(`${page.page}:`);
    page.errors.forEach((error) => {
      console.log(`  - ${error}`);
    });
  });
  console.log(
    `site: ${report.root}; pages: ${String(report.pages.length)}; errors: ${String(report.errorCount)}; external links: ${String(report.externalLinks.length)}`,
  );
  report.externalLinks.forEach((link) => {
    console.log(`  external: ${link}`);
  });
}

async function main(argv: readonly string[]): Promise<void> {
  const roots = argv.filter((arg) => !arg.startsWith("-"));
  if (roots.length === 0) {
    console.error("Usage: node tools/course/check-site/check-site.ts <site-directory> [...]");
    process.exitCode = EXIT_USAGE;
    return;
  }
  let failed = false;
  for (const root of roots) {
    const report = await checkSite(root);
    printReport(report);
    if (report.errorCount > 0) failed = true;
  }
  process.exitCode = failed ? 1 : 0;
}

if (import.meta.main) await main(process.argv.slice(2));
