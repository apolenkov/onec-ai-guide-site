/**
 * Shared helpers for the TTS scripts: spoken lines, the answer cache, the
 * macOS keychain and the HTTP call.
 *
 * The scripts keep the text on disk and spend money only on changed lines, so
 * the cache key is this exact JSON, byte for byte:
 * `json.dumps([...], ensure_ascii=False)` with its `", "` and `": "` separators.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { isRecord } from "../diagrams/shape.ts";

const ERROR_BODY_LIMIT = 300;
const KIB = 1024;
const MIB = KIB * KIB;
const MAX_BUFFER_MIB = 64;
const MAX_BUFFER = MAX_BUFFER_MIB * MIB;
const HTTP_SUCCESS_MIN = 200;
const HTTP_SUCCESS_MAX = 300;

/** A line that still needs a request: its number from one, its text and its cache file. */
export interface PendingLine {
  line: number;
  text: string;
  file: string;
}

/** The status and the body of a non-2xx answer. */
export interface HttpFailure {
  status: number;
  body: string;
}

/** The parts of a failed request that `requestFailure` turns into a message. */
export interface RequestFailureInput {
  service: string;
  line: number;
  error: unknown;
  /** Text that replaces the body of the answer for one status; `undefined` keeps the body. */
  hint?: (status: number) => string | undefined;
}

/** The parts of one POST: the address, the headers, the body and the proxy ("" goes direct). */
export interface PostRequest {
  url: string;
  headers: Record<string, string>;
  body: string;
  proxy: string;
}

/** Order of two keys by UTF-16 code units, the order `pythonJson` writes them in. */
function compareKeys(left: string, right: string): number {
  if (left < right) return -1;
  return left > right ? 1 : 0;
}

function objectJson(value: object): string {
  const entries = Object.entries(value).sort(([left], [right]) => compareKeys(left, right));
  return `{${entries.map(([key, item]) => `${JSON.stringify(key)}: ${pythonJson(item)}`).join(", ")}}`;
}

function primitiveJson(value: unknown): string {
  if (typeof value === "boolean" || typeof value === "number") return String(value);
  if (typeof value === "string") return JSON.stringify(value);
  throw new TypeError(`not JSON: ${typeof value}`);
}

/** JSON the way Python writes it with `ensure_ascii=False` and sorted keys. */
export function pythonJson(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return `[${value.map(pythonJson).join(", ")}]`;
  if (typeof value === "object") return objectJson(value);
  return primitiveJson(value);
}

/** Arguments of a TTS script: the values in order and whether `--dry-run` was given. */
export function splitArgs(argv: readonly string[]): {
  positional: string[];
  dryRun: boolean;
} {
  const positional = argv.filter((argument) => argument !== "--dry-run");
  return { positional, dryRun: positional.length !== argv.length };
}

/** Two-digit line number as the scripts print it and name the wav files: `01`. */
export function lineLabel(line: number): string {
  return String(line).padStart(2, "0");
}

/** The value, or `undefined` when it is missing or empty: an empty variable falls back like an unset one. */
export function nonEmpty(value: string | undefined): string | undefined {
  return value === "" ? undefined : value;
}

/** An error for a non-2xx answer; `httpFailureOf` reads the status and the body back from it. */
export function httpError(status: number, body: string): Error {
  return new Error(`HTTP ${String(status)}`, { cause: { kind: "http", status, body } });
}

function httpFailureFromCause(cause: unknown): HttpFailure | undefined {
  if (!isRecord(cause)) return undefined;
  const { kind, status, body } = cause;
  return kind === "http" && typeof status === "number" && typeof body === "string"
    ? { status, body }
    : undefined;
}

/** The status and the body of an error made by `httpError`; `undefined` for any other error. */
export function httpFailureOf(error: unknown): HttpFailure | undefined {
  return error instanceof Error ? httpFailureFromCause(error.cause) : undefined;
}

/** Message for a request that failed; `hint` may replace the body text for one status. */
export function requestFailure({
  service,
  line,
  error,
  hint = () => undefined,
}: RequestFailureInput): string {
  const where = `line ${lineLabel(line)}`;
  const failure = httpFailureOf(error);
  if (failure) {
    const detail = hint(failure.status) ?? `: ${failure.body.slice(0, ERROR_BODY_LIMIT)}`;
    return `${where}: ${service} answered ${String(failure.status)}${detail}`;
  }
  const reason = error instanceof Error ? error.message : String(error);
  return `${where}: cannot reach ${service}: ${reason}`;
}

/** Exit code of a call without a known TTS (EX_USAGE). */
export const USAGE = 64;

/** The TTS that `value` names; undefined when it is empty, unknown or built-in object key. */
export function ttsChoice(
  value: string | undefined,
  known: ReadonlySet<string> | ReadonlyMap<string, unknown>,
): string | undefined {
  return value !== undefined && known.has(value) ? value : undefined;
}

/** One non-empty trimmed line per audio file. */
export function readLines(file: string): string[] {
  return readFileSync(file, "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/** Cache file for a request: the SHA-256 of the request parameters. */
export function cacheFile(cache: string, key: unknown): string {
  return join(cache, `${createHash("sha256").update(pythonJson(key)).digest("hex")}.mp3`);
}

/** Lines that still need a request (missing or empty cache file). */
export function pending(lines: string[], file: (text: string) => string): PendingLine[] {
  return lines
    .map((text, index) => ({ line: index + 1, text, file: file(text) }))
    .filter((item) => !(existsSync(item.file) && statSync(item.file).size > 0));
}

/** How many characters the lines would send to the service. */
export function countCharacters(todo: readonly PendingLine[]): number {
  return todo.reduce((sum, item) => sum + item.text.length, 0);
}

/** Password from the macOS keychain; empty when the item is missing. */
export function keychain(service: string): string {
  const result = spawnSync("security", ["find-generic-password", "-s", service, "-w"], {
    encoding: "utf8",
  });
  return result.stdout.trim();
}

/** One curl config value: double-quoted, with backslashes and quotes escaped. */
function configValue(value: string): string {
  if (/[\r\n]/.test(value)) throw new Error("header value contains a newline");
  return `"${value.replaceAll("\\", "\\\\").replaceAll('"', '\\"')}"`;
}

/** The lines of the curl config file: one `header` per header, then the `proxy` if there is one. */
function configLines({ headers, proxy }: Pick<PostRequest, "headers" | "proxy">): string[] {
  const lines = Object.entries(headers).map(
    ([name, value]) => `header = ${configValue(`${name}: ${value}`)}`,
  );
  return proxy ? [...lines, `proxy = ${configValue(proxy)}`] : lines;
}

/** The curl command line; an empty proxy means a direct call, so the proxy variables are disabled. */
function curlArguments(paths: {
  answer: string;
  config: string;
  proxy: string;
  url: string;
}): string[] {
  const { answer, config, proxy, url } = paths;
  const noProxy = proxy ? [] : ["--noproxy", "*"];
  const base = ["-sS", "--max-time", "180", "-o", answer, "-w", "%{http_code}", "--config", config];
  return [...base, ...noProxy, "--data-binary", "@-", url];
}

/** Node's write to a child that closed stdin; curl's own status and stderr are the real answer. */
function closedStdin(error: Error | undefined): boolean {
  return isRecord(error) && error.code === "EPIPE";
}

/** Run curl and return what it printed on stdout (the status code); throws if it did not run or failed. */
function runCurl(args: string[], body: string): string {
  const result = spawnSync("curl", args, { input: body, maxBuffer: MAX_BUFFER });
  if (result.error && !closedStdin(result.error)) throw new Error(result.error.message);
  if (result.status !== 0) {
    const detail = result.stderr.toString().trim();
    throw new Error(detail || `curl exited with code ${String(result.status)}`);
  }
  return result.stdout.toString().trim();
}

function isSuccess(status: number): boolean {
  return Number.isInteger(status) && status >= HTTP_SUCCESS_MIN && status < HTTP_SUCCESS_MAX;
}

/** The answer body for a 2xx status; throws `httpError` for any other (an unreadable status counts as 0). */
function checkStatus(statusText: string, data: Buffer): Buffer {
  const status = Number(statusText);
  if (isSuccess(status)) return data;
  throw httpError(Number.isInteger(status) ? status : 0, data.toString("utf8"));
}

/**
 * POST through curl, which honours the local proxy. Returns the answer body; throws `httpError` on a non-2xx status.
 *
 * Headers and the proxy travel in a private curl config file (mode 600) that is
 * removed with its folder: command-line arguments are visible to every local
 * user in `ps`, and the API key or proxy credentials must not leak that way. An
 * empty proxy means a direct call, so curl's proxy environment variables are
 * disabled with `--noproxy "*"`.
 */
export function post({ url, headers, body, proxy }: PostRequest): Buffer {
  const folder = mkdtempSync(join(tmpdir(), "tts-"));
  const answer = join(folder, "answer");
  const config = join(folder, "curl.conf");
  try {
    writeFileSync(config, `${configLines({ headers, proxy }).join("\n")}\n`, { mode: 0o600 });
    const status = runCurl(curlArguments({ answer, config, proxy, url }), body);
    return checkStatus(status, existsSync(answer) ? readFileSync(answer) : Buffer.alloc(0));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** Convert one cached answer to the 44.1 kHz mono wav the video build expects. */
export function writeWav(source: string, target: string): void {
  const result = spawnSync(
    "ffmpeg",
    ["-nostdin", "-v", "error", "-y", "-i", source, "-ar", "44100", "-ac", "1", target],
    { stdio: "inherit" },
  );
  if (result.status !== 0) throw new Error(`ffmpeg failed for ${target}`);
}

/** One wav per line (`01.wav`, `02.wav`, ...) in `out`, converted from the cached answer `cached` gives for the text. */
export function writeWavs(
  lines: readonly string[],
  out: string,
  cached: (text: string) => string,
): void {
  ensureFolder(out);
  lines.forEach((text, index) => {
    writeWav(cached(text), join(out, `${lineLabel(index + 1)}.wav`));
  });
}

export function storeAnswer(source: Buffer, target: string): void {
  const part = `${target}.part`;
  writeFileSync(part, source);
  renameSync(part, target);
}

export function ensureFolder(folder: string): void {
  mkdirSync(folder, { recursive: true });
}

export function die(message: string): never {
  console.error(message);
  process.exit(1);
}
