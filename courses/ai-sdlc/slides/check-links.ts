#!/usr/bin/env node
/**
 * Lists every link URI in a built deck PDF and fails if there are none or any points to a private
 * repository or a local file. With --http also checks that each page answers 200 without login.
 *
 *   node courses/ai-sdlc/slides/check-links.ts [--http] <deck.pdf>
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/** A link action in the PDF body: `/URI (address)` on one line. */
const URI = /\/URI ?\(([^)\r\n]*)\)/g;
const PRIVATE_OR_LOCAL =
  /github\.com\/apolenkov\/(private-notes|private-course)|file:/i;
const ATTEMPTS = 2;
const TIMEOUT_MS = 30_000;

export type Options = { checkHttp: boolean; pdf: string };

/** Reads `[--http] <deck.pdf>`; undefined when the PDF is missing. */
export function parseArgs(args: readonly string[]): Options | undefined {
  const checkHttp = args[0] === "--http";
  const pdf = checkHttp ? args[1] : args[0];
  return pdf ? { checkHttp, pdf } : undefined;
}

/** The distinct link URIs of a PDF, sorted; bytes of each URI are read as UTF-8. */
export function pdfUris(pdf: Uint8Array): string[] {
  const text = Buffer.from(pdf).toString("latin1");
  const uris = [...text.matchAll(URI)].map((match) =>
    Buffer.from(match[1] ?? "", "latin1").toString("utf8"),
  );
  return [...new Set(uris)].sort();
}

export function isPrivateOrLocal(uri: string): boolean {
  return PRIVATE_OR_LOCAL.test(uri);
}

/** The address a page check opens: the URI without its fragment. */
export function pageAddress(uri: string): string {
  return uri.split("#", 1)[0] ?? uri;
}

/** The last line of the report; `failed` is undefined when pages were not opened. */
export function summary(
  uris: readonly string[],
  privateOrLocal: number,
  failed: number | undefined,
): string {
  const opened =
    failed === undefined
      ? "availability not checked, pass --http"
      : `unavailable: ${failed}`;
  return `URI: ${uris.length}, private repositories and local files: ${privateOrLocal}, ${opened}`;
}

export function passed(
  uris: readonly string[],
  privateOrLocal: number,
  failed: number | undefined,
): boolean {
  return uris.length > 0 && privateOrLocal === 0 && (failed ?? 0) === 0;
}

/** HTTP status of a page after redirects, or `error <reason>`; two attempts, as a browser would see it. */
async function pageStatus(uri: string): Promise<string> {
  let status = "";
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    try {
      const response = await fetch(pageAddress(uri), {
        redirect: "follow",
        headers: { "user-agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      await response.body?.cancel();
      status = String(response.status);
    } catch (error) {
      status = `error ${error instanceof Error ? error.message : String(error)}`;
    }
    if (status === "200") break;
  }
  return status;
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  if (!options) {
    console.error(
      "Usage: node courses/ai-sdlc/slides/check-links.ts [--http] <deck.pdf>",
    );
    process.exit(2);
  }
  const uris = pdfUris(readFileSync(resolve(options.pdf)));
  const privateOrLocal = uris.filter(isPrivateOrLocal).length;
  let failed: number | undefined;
  if (options.checkHttp) {
    failed = 0;
    for (const uri of uris) {
      const status = await pageStatus(uri);
      console.log(`${status} ${uri}`);
      if (status !== "200") failed++;
    }
  } else {
    console.log(uris.join("\n"));
  }
  console.log(summary(uris, privateOrLocal, failed));
  if (!passed(uris, privateOrLocal, failed)) process.exitCode = 1;
}

if (import.meta.main) await main();
