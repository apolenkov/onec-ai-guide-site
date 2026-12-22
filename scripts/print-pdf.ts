#!/usr/bin/env node
// Reprints the PDF editions from the maintained HTML:
//   npm run print:pdf                         all of them
//   npm run print:pdf -- docs/decision.pdf    only the named ones
// The briefing uses its page styles; the guides combine their chapter parts with guide-print.css.
// The PowerPoint copy of the briefing is built by build:briefing.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import path from "node:path";

import type { Browser, Page } from "@playwright/test";
import { chromium } from "@playwright/test";

import { LINE_MARKS, PRINT_EXCLUDED_SELECTOR, ROOT, SITE_URL } from "./lib/site.ts";

interface GuideHeading {
  readonly content: string;
  readonly title: string;
}

interface PartArguments {
  readonly publicUrl: string;
  readonly excluded: string;
}

const PRINTED: Readonly<Record<string, string>> = {
  "training/briefing.pdf": "training/briefing.html",
};
const GUIDES: Readonly<Record<string, readonly string[]>> = {
  "docs/decision.pdf": [
    "docs/decision.html",
    "docs/decision-02.html",
    "docs/decision-03.html",
    "docs/decision-04.html",
  ],
  "docs/operating-model.pdf": [
    "docs/operating-model.html",
    "docs/operating-model-02.html",
    "docs/operating-model-03.html",
  ],
};
// A port of its own, so the script never prints another site that happens to be running.
const PORT = 8733;
const UTF8 = "utf8";
const GUIDE_STYLES = path.join(ROOT, "scripts/guide-print.css");

function startServer() {
  return spawn(process.execPath, [path.join(ROOT, "scripts/serve.ts")], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: ["ignore", "pipe", "inherit"],
  });
}

type ServerProcess = ReturnType<typeof startServer>;

async function waitForServer(server: ServerProcess): Promise<void> {
  const serverStopped = new Promise<never>((_, reject) => {
    server.once("exit", (code: number | null) => {
      reject(
        new Error(
          `The preview server stopped with code ${String(code)}; is port ${String(PORT)} in use?`,
        ),
      );
    });
  });
  await Promise.race([once(server.stdout, "data"), serverStopped]);
}

async function launchBrowser(): Promise<Browser> {
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  return chromium.launch(executablePath ? { executablePath } : {});
}

async function rewriteMainLinks(page: Page, html: string): Promise<void> {
  await page.locator("main").evaluate((main, publicUrl) => {
    for (const link of main.querySelectorAll<HTMLAnchorElement>("a[href]")) {
      link.href = new URL(link.getAttribute("href") ?? "", publicUrl).href;
    }
  }, new URL(html, SITE_URL).href);
}

/** The marks for the ends of lines are for a phone: in a PDF they would split the words that a reader copies. */
async function removeLineMarks(page: Page): Promise<void> {
  await page.locator("body").evaluate((body, marks) => {
    const texts = body.ownerDocument.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const { currentNode } = texts;
      currentNode.nodeValue = (currentNode.nodeValue ?? "").replace(new RegExp(marks, "gu"), "");
    }
  }, LINE_MARKS.source);
}

/** The page sets its own size with @page; the edition is printed with backgrounds, as on screen. */
async function savePdf(page: Page, pdf: string, source: string): Promise<void> {
  await removeLineMarks(page);
  await page.pdf({
    path: path.join(ROOT, pdf),
    preferCSSPageSize: true,
    printBackground: true,
  });
  console.log(`Printed ${pdf} from ${source}.`);
}

async function printPrinted(page: Page, requested: readonly string[]): Promise<void> {
  for (const [pdf, html] of Object.entries(PRINTED).filter(([name]) => requested.includes(name))) {
    await page.goto(`http://127.0.0.1:${String(PORT)}/${html}`, { waitUntil: "networkidle" });
    await rewriteMainLinks(page, html);
    await savePdf(page, pdf, html);
  }
}

/** The chapter heading stands in the page header, above the text; it also titles the PDF. */
function extractHeading(page: Page): Promise<GuideHeading> {
  return page.locator("main h1").evaluate((heading) => ({
    content: heading.outerHTML,
    title: heading.textContent.replace(/\s+/g, " ").trim(),
  }));
}

function extractPart(page: Page, html: string): Promise<string> {
  const publicUrl = new URL(html, SITE_URL).href;
  const excluded = PRINT_EXCLUDED_SELECTOR;
  return page.locator(".main-article").evaluate(
    (original, args: PartArguments) => {
      if (!(original instanceof HTMLElement)) throw new Error("the article is not HTML");
      const article = original.cloneNode(true);
      if (!(article instanceof HTMLElement)) throw new Error("the article copy is not HTML");
      article.querySelectorAll(args.excluded).forEach((element) => {
        element.remove();
      });
      // A closed <details> would print its summary only, so every answer is opened for the edition.
      article.querySelectorAll("details").forEach((details) => {
        details.setAttribute("open", "");
      });
      for (const link of article.querySelectorAll<HTMLAnchorElement>("a[href]")) {
        link.href = new URL(link.getAttribute("href") ?? "", args.publicUrl).href;
      }
      return article.innerHTML;
    },
    { publicUrl, excluded },
  );
}

async function setGuideDocument(
  page: Page,
  articles: readonly string[],
  title: string,
): Promise<void> {
  const guideStyles = await readFile(GUIDE_STYLES, UTF8);
  await page.setContent(
    `<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>${guideStyles}</style></head><body><main>${articles.join("\n")}</main></body></html>`,
    { waitUntil: "networkidle" },
  );
  await page.locator("head").evaluate((head, documentTitle) => {
    const document = head.ownerDocument;
    document.title = documentTitle;
  }, title);
}

async function printGuide(page: Page, pdf: string, parts: readonly string[]): Promise<void> {
  const articles: string[] = [];
  let title = "";
  for (const [index, html] of parts.entries()) {
    await page.goto(`http://127.0.0.1:${String(PORT)}/${html}`, { waitUntil: "networkidle" });
    if (index === 0) {
      const heading = await extractHeading(page);
      title = heading.title;
      articles.push(heading.content);
    }
    articles.push(await extractPart(page, html));
  }
  await setGuideDocument(page, articles, title);
  await savePdf(page, pdf, parts.join(" + "));
}

async function printGuides(page: Page, requested: readonly string[]): Promise<void> {
  for (const [pdf, parts] of Object.entries(GUIDES).filter(([name]) => requested.includes(name))) {
    await printGuide(page, pdf, parts);
  }
}

/** The PDFs named on the command line, or all of them. */
function requestedPdfs(names: readonly string[]): readonly string[] {
  const known = [...Object.keys(PRINTED), ...Object.keys(GUIDES)];
  const unknown = names.filter((name) => !known.includes(name));
  if (unknown.length > 0) {
    throw new Error(`Cannot print ${unknown.join(", ")}; choose from ${known.join(", ")}`);
  }
  return names.length > 0 ? names : known;
}

async function printPdfs(requested: readonly string[]): Promise<void> {
  const server = startServer();
  let browser: Browser | undefined;
  try {
    await waitForServer(server);
    browser = await launchBrowser();
    const page = await browser.newPage();
    await printPrinted(page, requested);
    await printGuides(page, requested);
  } finally {
    await browser?.close();
    server.kill();
  }
}

await printPdfs(requestedPdfs(process.argv.slice(2)));
