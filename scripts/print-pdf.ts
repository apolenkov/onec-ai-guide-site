#!/usr/bin/env node
// Reprints the PDF editions from the maintained HTML:
//   npm run print:pdf
// The briefing uses its page styles; the guides combine their chapter parts with guide-print.css.
// DOCX and PPTX remain separately edited Office layouts, checked by check:downloads.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import { PRINT_EXCLUDED_SELECTOR, ROOT, SITE_URL } from "./lib/site.ts";

const PRINTED = { "training/briefing.pdf": "training/briefing.html" };
const GUIDES = {
  "docs/decision.pdf": ["docs/decision.html", "docs/decision-02.html"],
  "docs/operating-model.pdf": ["docs/operating-model.html", "docs/operating-model-02.html"],
};
// A port of its own, so the script never prints another site that happens to be running.
const PORT = 8733;

const server = spawn(process.execPath, [path.join(ROOT, "scripts/serve.ts")], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(([code]) => {
      throw new Error(`The preview server stopped with code ${code}; is port ${PORT} in use?`);
    }),
  ]);
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined });
  const page = await browser.newPage();
  for (const [pdf, html] of Object.entries(PRINTED)) {
    await page.goto(`http://127.0.0.1:${PORT}/${html}`, { waitUntil: "networkidle" });
    await page.locator("main").evaluate((main, publicUrl) => {
      for (const link of main.querySelectorAll("a[href]")) {
        link.href = new URL(link.getAttribute("href"), publicUrl).href;
      }
    }, new URL(html, SITE_URL).href);
    // The page sets its own size with @page; the edition is printed with backgrounds, as on screen.
    await page.pdf({ path: path.join(ROOT, pdf), preferCSSPageSize: true, printBackground: true });
    console.log(`Printed ${pdf} from ${html}.`);
  }
  const guideStyles = await readFile(path.join(ROOT, "scripts/guide-print.css"), "utf8");
  for (const [pdf, parts] of Object.entries(GUIDES)) {
    const articles = [];
    let title;
    for (const [index, html] of parts.entries()) {
      await page.goto(`http://127.0.0.1:${PORT}/${html}`, { waitUntil: "networkidle" });
      const part = await page.locator(".main-article").evaluate((original, { index, publicUrl, excluded }) => {
        const article = original.cloneNode(true);
        article.querySelectorAll(excluded).forEach((element) => element.remove());
        const heading = article.querySelector("h1");
        const title = heading?.textContent;
        if (index > 0) heading?.remove();
        for (const link of article.querySelectorAll("a[href]")) {
          link.href = new URL(link.getAttribute("href"), publicUrl).href;
        }
        return { content: article.innerHTML, title };
      }, { index, publicUrl: new URL(html, SITE_URL).href, excluded: PRINT_EXCLUDED_SELECTOR });
      title ??= part.title;
      articles.push(part.content);
    }
    await page.setContent(`<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>${guideStyles}</style></head><body><main>${articles.join("\n")}</main></body></html>`, { waitUntil: "networkidle" });
    await page.locator("head").evaluate((head, title) => { head.ownerDocument.title = title; }, title);
    await page.pdf({ path: path.join(ROOT, pdf), preferCSSPageSize: true, printBackground: true });
    console.log(`Printed ${pdf} from ${parts.join(" + ")}.`);
  }
} finally {
  await browser?.close();
  server.kill();
}
