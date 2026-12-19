/**
 * Lists every link URI in a built deck PDF and fails if there are none or any points to a private
 * repository or a local file. It makes no request by default; only with --online does it also check that
 * each page answers 200 without login.
 *
 *   npm run check:deck-links -- [--online] <deck.pdf>
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/** A link action in the PDF body: `/URI (address)` on one line. */
const URI = /\/URI ?\(([^)\r\n]*)\)/g;
// Every repository of the maintainer except the two public ones is treated as private.
const PRIVATE_OR_LOCAL = /github\.com\/apolenkov\/(?!onec-ai-guide-site|portfolio-site)|file:/i;
const ATTEMPTS = 2;
const TIMEOUT_MS = 30_000;

export interface Options {
  online: boolean;
  pdf: string;
}

/** Reads `[--online] <deck.pdf>` (the flag may stand anywhere); undefined for no PDF, a second path or any other flag. */
export function parseArgs(args: readonly string[]): Options | undefined {
  const flags = args.filter((arg) => arg.startsWith("--"));
  const [pdf, ...extra] = args.filter((arg) => !arg.startsWith("--"));
  const online = flags.length === 1;
  const known = flags.length === 0 || (online && flags[0] === "--online");
  return pdf && extra.length === 0 && known ? { online, pdf } : undefined;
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

/** The last line of the report; `failed` is undefined when pages were not opened (no --online). */
export function summary(
  uris: readonly string[],
  privateOrLocal: number,
  failed: number | undefined,
): string {
  const opened =
    failed === undefined
      ? "availability not checked, pass --online"
      : `unavailable: ${String(failed)}`;
  return `URI: ${String(uris.length)}, private repositories and local files: ${String(privateOrLocal)}, ${opened}`;
}

export function passed(
  uris: readonly string[],
  privateOrLocal: number,
  failed: number | undefined,
): boolean {
  return uris.length > 0 && privateOrLocal === 0 && (failed ?? 0) === 0;
}

/** One try to open a page: its HTTP status after redirects, or `error <reason>`. */
async function fetchStatus(uri: string): Promise<string> {
  try {
    const response = await fetch(pageAddress(uri), {
      redirect: "follow",
      headers: { "user-agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    await response.body?.cancel();
    return String(response.status);
  } catch (error) {
    return `error ${error instanceof Error ? error.message : String(error)}`;
  }
}

/** HTTP status of a page after redirects, or `error <reason>`; two attempts, as a browser would see it. */
async function pageStatus(uri: string, attempts = ATTEMPTS): Promise<string> {
  const status = await fetchStatus(uri);
  return status === "200" || attempts <= 1 ? status : pageStatus(uri, attempts - 1);
}

/** Opens the pages one after another, prints each status and returns how many did not answer 200. */
async function failedPages(uris: readonly string[]): Promise<number> {
  const [uri, ...rest] = uris;
  if (uri === undefined) return 0;
  const status = await pageStatus(uri);
  console.log(`${status} ${uri}`);
  return (status === "200" ? 0 : 1) + (await failedPages(rest));
}

/** Opens the pages when `--online` is given; undefined when they were only listed. */
async function checkPages(options: Options, uris: readonly string[]): Promise<number | undefined> {
  if (!options.online) {
    console.log(uris.join("\n"));
    return undefined;
  }
  return failedPages(uris);
}

/** Runs the check; the exit code is 0 when the deck passed, 1 when it did not, 2 for a wrong command line. */
async function main(): Promise<number> {
  const options = parseArgs(process.argv.slice(2));
  if (!options) {
    console.error("Usage: npm run check:deck-links -- [--online] <deck.pdf>");
    return 2;
  }
  const uris = pdfUris(readFileSync(resolve(options.pdf)));
  const privateOrLocal = uris.filter(isPrivateOrLocal).length;
  const failed = await checkPages(options, uris);
  console.log(summary(uris, privateOrLocal, failed));
  return passed(uris, privateOrLocal, failed) ? 0 : 1;
}

if (import.meta.main) {
  const code = await main();
  process.stdout.write("", () => process.exit(code));
}
