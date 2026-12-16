/**
 * Builds deck.pdf and slide-NN.png of one deck from its index.html.
 *
 *   npm run deck:onec -- <deck folder name>
 *
 * Numbers marked `{{file.key}}` in index.html and in the scripts of the deck folder (slides-N.browser.ts) come
 * from courses/ai-sdlc/data/<file>.yaml: the build prints a filled copy, print.html, beside index.html, with
 * those scripts inline, so styles, shared scripts and fonts resolve as in the source; the copy is removed
 * after printing and ignored by Git. The page loads two shared scripts from files: ../deck.js, the pager of
 * every deck (written from tools/course/deck.browser.ts), and ../links.js (written from links.browser.ts).
 * Needs Google Chrome (CHROME overrides the path), pdftoppm and pdfinfo; the
 * ai-in-1c-development deck also needs qrencode for the QR code of the site.
 */
import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";

import { writeDeckScript } from "../../../tools/course/deck.ts";
import { browserOutput, toBrowserJs } from "../../../tools/lib/browser.ts";
import { valueOr } from "../../../tools/lib/env.ts";
import {
  type AttemptResult,
  runCommandAttempt,
  runWithRetry,
  workDirectory,
} from "../../../tools/lib/media.ts";
import { fillData } from "./data-tokens.ts";

const SITE = "https://apolenkov.github.io/onec-ai-guide-site/";
const DEFAULT_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const CHROME_TIMEOUT_MS = 30_000;
const PDF_HEADER = "%PDF-";

/** A script of the deck folder itself, `<script src="slides-2.js">`; the shared `../deck.js` stays a file. */
const LOCAL_SCRIPT = /<script src="([^"/]+\.js)"><\/script>/g;
/** Any script the page loads from a file. */
const SCRIPT_FILE = /<script src="([^"]+\.js)"><\/script>/g;
/** The pager of the decks: one script for all of them, written from tools/course/deck.browser.ts. */
const PAGER_SCRIPT = "../deck.js";

/** Browser source of a page script: `slides-2.js` → `slides-2.browser.ts`. */
export function browserSource(script: string): string {
  return script.replace(/\.js$/, ".browser.ts");
}

/** Puts each script of the deck folder inline; `read` returns the browser code of one script name. */
export function inlineLocalScripts(html: string, read: (script: string) => string): string {
  return html.replace(LOCAL_SCRIPT, (_tag, src: string) => `<script>${read(src)}</script>`);
}

/** The scripts a page still loads from files, as written in `src`. */
export function scriptFiles(html: string): string[] {
  return [...html.matchAll(SCRIPT_FILE)].flatMap((match) =>
    match[1] === undefined ? [] : [match[1]],
  );
}

/** Writes one shared script the print page loads from a file: the pager, or a `.js` built from its `.browser.ts`. */
function writeSharedScript(deckDir: string, src: string): void {
  if (src === PAGER_SCRIPT) {
    writeDeckScript(join(deckDir, ".."));
    return;
  }
  const browser = join(deckDir, browserSource(src));
  if (existsSync(browser))
    writeFileSync(browserOutput(browser), toBrowserJs(readFileSync(browser, "utf8")));
}

/**
 * Writes the filled copy of a deck page, local scripts inline, next to its source and returns its path.
 * Each shared script the copy loads from a file is written: the pager from tools/course/deck.browser.ts, any other
 * from its `.browser.ts` next to it.
 */
export function writePrintPage(deckDir: string): string {
  const page = join(deckDir, "print.html");
  const source = inlineLocalScripts(readFileSync(join(deckDir, "index.html"), "utf8"), (src) =>
    toBrowserJs(readFileSync(join(deckDir, browserSource(src)), "utf8")),
  );
  scriptFiles(source).forEach((src) => {
    writeSharedScript(deckDir, src);
  });
  writeFileSync(page, fillData(source));
  return page;
}

/** pdftoppm numbers pages without padding for short decks; slides are always slide-NN.png. */
export function paddedSlideName(name: string): string {
  return name.replace(/^slide-(\d)\.png$/, "slide-0$1.png");
}

function tool(command: string, args: string[], cwd: string): string {
  try {
    return execFileSync(command, args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch (error) {
    throw new Error(
      `${command} failed: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
}

interface PdfOptions {
  deckDir: string;
  page: string;
  chrome?: string;
  tempRoot?: string;
}

interface PdfAttemptJob {
  chrome: string;
  deckDir: string;
  page: string;
  work: string;
}

function chromePrintArgs(page: string, profile: string, output: string): string[] {
  return [
    "--headless=new",
    "--use-mock-keychain",
    "--disable-gpu",
    "--no-pdf-header-footer",
    "--run-all-compositor-stages-before-draw",
    `--user-data-dir=${profile}`,
    "--virtual-time-budget=10000",
    `--print-to-pdf=${output}`,
    pathToFileURL(page).href,
  ];
}

function pdfAttempt(job: PdfAttemptJob): AttemptResult<void> {
  return workDirectory(job.work, "attempt-", (attempt) => {
    const profile = mkdtempSync(join(attempt, "profile-"));
    const output = join(attempt, "deck.pdf");
    const failure = runCommandAttempt({
      command: job.chrome,
      args: chromePrintArgs(job.page, profile, output),
      cwd: job.deckDir,
      timeoutMs: CHROME_TIMEOUT_MS,
      step: "Chrome print deck.pdf",
    });
    if (failure !== undefined) return { ok: false, failure };
    if (!existsSync(output) || !readFileSync(output, "latin1").startsWith(PDF_HEADER))
      throw new Error("Chrome did not write deck.pdf");
    renameSync(output, join(job.deckDir, "deck.pdf"));
    return { ok: true, value: undefined };
  });
}

/** Prints the page to deck.pdf with headless Chrome (CHROME overrides the path). */
export function printPdf({
  deckDir,
  page,
  chrome = valueOr(process.env.CHROME, DEFAULT_CHROME),
  tempRoot = tmpdir(),
}: PdfOptions): void {
  workDirectory(tempRoot, "deck-chrome-", (work) => {
    runWithRetry({}, () => pdfAttempt({ chrome, deckDir, page, work }));
  });
}

/** Cuts deck.pdf into slide-NN.png, 1600 by 900, after removing the old slide pictures. */
export function renderSlides(deckDir: string): void {
  readdirSync(deckDir)
    .filter((name) => /^slide-.*\.png$/u.test(name))
    .forEach((name) => {
      rmSync(join(deckDir, name));
    });
  tool(
    "pdftoppm",
    ["-png", "-r", "72", "-scale-to-x", "1600", "-scale-to-y", "900", "deck.pdf", "slide"],
    deckDir,
  );
  readdirSync(deckDir).forEach((name) => {
    const padded = paddedSlideName(name);
    if (padded !== name) renameSync(join(deckDir, name), join(deckDir, padded));
  });
}

export function stageDeck(deck: string, root: string): string {
  if (!/^[a-z0-9-]+$/u.test(deck)) throw Error("invalid deck name");
  const source = join(import.meta.dirname, deck);
  const deckDir = join(root, "courses/ai-sdlc/slides", deck);
  cpSync(source, deckDir, { recursive: true, filter: (path) => basename(path) !== "video" });
  cpSync(join(import.meta.dirname, "links.browser.ts"), join(deckDir, "../links.browser.ts"));
  cpSync(
    join(import.meta.dirname, "../../../tools/fonts/montserrat"),
    join(root, "tools/fonts/montserrat"),
    { recursive: true },
  );
  return deckDir;
}
export function buildDeck(deck: string): void {
  const cache = join(import.meta.dirname, "../../../.cache");
  mkdirSync(cache, { recursive: true });
  const stage = mkdtempSync(join(cache, "onec-deck-"));
  try {
    const deckDir = stageDeck(deck, stage);
    const target = join(cache, "build/standalone/courses/ai-sdlc/slides", deck);
    mkdirSync(target, { recursive: true });
    renderDeck(deckDir, target);
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
function renderDeck(deckDir: string, target: string): void {
  const deck = basename(deckDir);
  if (!existsSync(join(deckDir, "index.html"))) throw new Error(`no deck: ${deckDir}/index.html`);
  if (deck === "ai-in-1c-development") tool("qrencode", ["-o", "qr-site.png", SITE], deckDir);
  const page = writePrintPage(deckDir);
  try {
    printPdf({ deckDir: target, page, tempRoot: deckDir });
  } finally {
    unlinkSync(page);
  }
  renderSlides(target);
  const pages = /^Pages:\s+(\d+)/m.exec(tool("pdfinfo", ["deck.pdf"], target))?.[1];
  console.log(`pages: ${pages ?? "?"}`);
}

function main(): void {
  const deck = process.argv[2];
  if (!deck) {
    console.error("Usage: npm run deck:onec -- <deck folder name>");
    process.exit(2);
  }
  buildDeck(deck);
}

if (import.meta.main) main();
