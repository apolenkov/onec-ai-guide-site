#!/usr/bin/env node
/**
 * Builds deck.pdf and slide-NN.png of one deck from its index.html.
 *
 *   node courses/ai-sdlc/slides/build.ts <deck folder name>
 *
 * Numbers marked `{{cases.…}}` in index.html come from courses/ai-sdlc/data/cases.json:
 * the build prints a filled copy, print.html, beside index.html, so styles, scripts and fonts
 * resolve as in the source; the copy is removed after printing and ignored by Git.
 * Needs Google Chrome (CHROME overrides the path), pdftoppm and pdfinfo; the
 * ai-in-1c-development deck also needs qrencode for the QR code of the site.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { fillData } from "./data-tokens.ts";

const SITE = "https://apolenkov.github.io/onec-ai-guide/";
const DEFAULT_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

/** Writes the filled copy of a deck page next to its source and returns its path. */
export function writePrintPage(deckDir: string): string {
  const page = join(deckDir, "print.html");
  writeFileSync(page, fillData(readFileSync(join(deckDir, "index.html"), "utf8")));
  return page;
}

/** pdftoppm numbers pages without padding for short decks; slides are always slide-NN.png. */
export function paddedSlideName(name: string): string {
  return name.replace(/^slide-(\d)\.png$/, "slide-0$1.png");
}

function tool(command: string, args: string[], cwd: string): string {
  try {
    return execFileSync(command, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch (error) {
    throw new Error(`${command} failed: ${(error as Error).message}`);
  }
}

export function buildDeck(deck: string): void {
  const deckDir = join(import.meta.dirname, deck);
  if (!existsSync(join(deckDir, "index.html"))) throw new Error(`no deck: ${deckDir}/index.html`);
  if (deck === "ai-in-1c-development") tool("qrencode", ["-o", "qr-site.png", SITE], deckDir);
  const page = writePrintPage(deckDir);
  try {
    tool(process.env.CHROME || DEFAULT_CHROME, [
      "--headless=new",
      "--disable-gpu",
      "--no-pdf-header-footer",
      "--run-all-compositor-stages-before-draw",
      `--user-data-dir=${mkdtempSync(join(tmpdir(), "deck-chrome-"))}`,
      "--virtual-time-budget=10000",
      `--print-to-pdf=${join(deckDir, "deck.pdf")}`,
      pathToFileURL(page).href,
    ], deckDir);
  } finally {
    unlinkSync(page);
  }
  tool("pdftoppm", ["-png", "-r", "72", "-scale-to-x", "1600", "-scale-to-y", "900", "deck.pdf", "slide"], deckDir);
  for (const name of readdirSync(deckDir)) {
    const padded = paddedSlideName(name);
    if (padded !== name) renameSync(join(deckDir, name), join(deckDir, padded));
  }
  const pages = /^Pages:\s+(\d+)/m.exec(tool("pdfinfo", ["deck.pdf"], deckDir))?.[1];
  console.log(`pages: ${pages ?? "?"}`);
}

if (import.meta.main) {
  const deck = process.argv[2];
  if (!deck) {
    console.error("Usage: node courses/ai-sdlc/slides/build.ts <deck folder name>");
    process.exit(2);
  }
  buildDeck(deck);
}
