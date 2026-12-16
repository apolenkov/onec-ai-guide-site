// Runs external programs (media tools, Chrome, draw.io): UTF-8 locale, timeout with SIGKILL of the own process group
// and one logged retry after a timeout.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";

const MAX_RETRIES = 1;
const DRAWIO_TIMEOUT_MS = 120_000;
const DRAWIO_KEYCHAIN_FLAG = "--use-mock-keychain";
const PDF_HEADER = "%PDF-";
const PDF_EOF = "%%EOF";
const PDF_TAIL_BYTES = 1024;
const PDF_PAGES_LINE = /^Pages:\s+(\d+)/mu;

export interface CommandFailure {
  timedOut: boolean;
  message: string;
}

export interface CommandAttempt {
  command: string;
  args: readonly string[];
  cwd?: string | undefined;
  env?: NodeJS.ProcessEnv | undefined;
  timeoutMs: number;
  step: string;
}

export interface RetryOptions {
  log?: ((line: string) => void) | undefined;
}

export type AttemptResult<T> = { ok: true; value: T } | { ok: false; failure: CommandFailure };

/** Signals the own process group of a positive pid; ESRCH means the group is already gone. */
export function killProcessGroup(
  pid: number | undefined,
  signal: NodeJS.Signals = "SIGKILL",
): void {
  if (pid === undefined || pid <= 0) return;
  try {
    process.kill(-pid, signal);
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code !== "ESRCH") throw error;
  }
}

/** Runs one external command with a timeout; returns a failure instead of throwing. */
export function runCommandAttempt(job: CommandAttempt): CommandFailure | undefined {
  const options = {
    stdio: "ignore" as const,
    cwd: job.cwd,
    env: job.env,
    timeout: job.timeoutMs,
    killSignal: "SIGKILL" as const,
    detached: process.platform !== "win32",
  };
  const result = spawnSync(job.command, job.args, options);
  killProcessGroup(result.pid);
  if ((result.error as NodeJS.ErrnoException | undefined)?.code === "ETIMEDOUT") {
    return { timedOut: true, message: `${job.step} timed out after ${String(job.timeoutMs)} ms` };
  }
  if (result.error !== undefined) {
    return { timedOut: false, message: `${job.step} failed to start: ${result.error.message}` };
  }
  if (result.signal !== null) {
    return { timedOut: false, message: `${job.step} stopped by ${result.signal}` };
  }
  if (result.status !== 0) {
    return { timedOut: false, message: `${job.step} exited with code ${String(result.status)}` };
  }
  return undefined;
}

/** The output line of a retry; stderr when the caller passed no logger. */
function commandLogger(log: ((line: string) => void) | undefined): (line: string) => void {
  return (
    log ??
    ((line: string) => {
      console.error(line);
    })
  );
}

/** Creates a fresh directory under `parent` and removes it after `run`, also on an error. */
export function workDirectory<T>(parent: string, prefix: string, run: (directory: string) => T): T {
  const directory = mkdtempSync(join(parent, prefix));
  try {
    return run(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

/** Runs `attempt` until it succeeds; retries only a timeout, at most once and with an output line. */
export function runWithRetry<T>(options: RetryOptions, attempt: () => AttemptResult<T>): T {
  const log = commandLogger(options.log);
  for (let index = 0; ; index += 1) {
    const outcome = attempt();
    if (outcome.ok) return outcome.value;
    const failure = outcome.failure;
    if (!failure.timedOut || index >= MAX_RETRIES) throw new Error(failure.message);
    log(`${failure.message}; retry ${String(index + 1)} of ${String(MAX_RETRIES)}`);
  }
}

export interface PdfCheck {
  env?: NodeJS.ProcessEnv | undefined;
  pages?: boolean | undefined;
}

function pdfPageCount(file: string, env: NodeJS.ProcessEnv | undefined): number {
  const info = spawnSync("pdfinfo", [file], {
    encoding: "utf8",
    env,
    stdio: ["ignore", "pipe", "ignore"],
  });
  const pages = Number(PDF_PAGES_LINE.exec(info.stdout)?.[1]);
  return Number.isFinite(pages) ? pages : 0;
}

/** The one PDF check: header, %%EOF in the last 1024 bytes and, where needed, at least one pdfinfo page. */
export function validatePdf(file: string, message: string, check: PdfCheck = {}): void {
  if (!existsSync(file)) throw new Error(message);
  const data = readFileSync(file, "latin1");
  if (!data.startsWith(PDF_HEADER) || !data.slice(-PDF_TAIL_BYTES).includes(PDF_EOF)) {
    throw new Error(message);
  }
  if (check.pages === true && pdfPageCount(file, check.env) < 1) {
    throw new Error(`pdfinfo reports no pages in ${basename(file)}`);
  }
}

export interface DrawioExport {
  program: string;
  file: string;
  target: string;
  args: (output: string) => readonly string[];
  validate: (output: string) => void;
  env?: NodeJS.ProcessEnv | undefined;
  timeoutMs?: number | undefined;
  log?: ((line: string) => void) | undefined;
}

function drawioAttempt(options: DrawioExport, work: string): AttemptResult<void> {
  return workDirectory(work, "attempt-", (attempt) => {
    const output = join(attempt, basename(options.target));
    const failure = runCommandAttempt({
      command: options.program,
      args: [DRAWIO_KEYCHAIN_FLAG, ...options.args(output)],
      env: options.env,
      timeoutMs: options.timeoutMs ?? DRAWIO_TIMEOUT_MS,
      step: `draw.io export ${options.file}`,
    });
    if (failure !== undefined) return { ok: false, failure };
    options.validate(output);
    renameSync(output, resolve(options.target));
    return { ok: true, value: undefined };
  });
}

/** The one draw.io launch: mock keychain, timeout, group kill, one logged retry and a fresh output per attempt. */
export function exportDrawio(options: DrawioExport): void {
  const target = resolve(options.target);
  mkdirSync(dirname(target), { recursive: true });
  workDirectory(dirname(target), ".drawio-export-", (work) => {
    runWithRetry({ log: options.log }, () => drawioAttempt(options, work));
  });
}

/** The environment of the programs that run: ours, with a UTF-8 locale so that ffmpeg reads the file names. */
export const childEnv = (): NodeJS.ProcessEnv => ({ ...process.env, LC_ALL: "en_US.UTF-8" });

/** Runs `command` in `cwd` (the current folder by default) with its output on the terminal. */
export function run(command: string, args: readonly string[], cwd?: string): void {
  execFileSync(command, args, { cwd, stdio: "inherit", env: childEnv() });
}

/** The output of `command` run in `cwd` (the current folder by default). */
export function output(command: string, args: readonly string[], cwd?: string): string {
  return execFileSync(command, args, { cwd, encoding: "utf8", env: childEnv() });
}

/** Prints `message` and ends the build with `code`. */
export function fail(message: string, code = 1): never {
  console.error(message);
  return process.exit(code);
}

/** The length of a media file in seconds, as ffprobe reads it. */
export function duration(file: string, cwd?: string): number {
  const args = ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file];
  return Number(output("ffprobe", args, cwd).trim());
}
