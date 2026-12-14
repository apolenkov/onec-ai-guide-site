/**
 * The local Qwen server of tts-neural.ts: the command line of the demo, the cached model, the offline
 * environment, the start with its waiting and errors, and the stop of the process.
 */
import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { accessSync, constants, existsSync, readdirSync, statSync } from "node:fs";
import { createServer, type Server } from "node:net";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import { connectGradio, type GradioClient, HOST } from "./gradio.ts";

const MODEL = "Qwen/Qwen3-TTS-12Hz-1.7B-Base";
const DEFAULT_STARTUP_TIMEOUT_MS = 10 * 60 * 1000;
/** How long the end of the child's output is waited for when a start fails. */
const OUTPUT_WAIT_MS = 2000;

/** A running Qwen server: its client, its process and its address. */
export interface QwenBackend {
  client: GradioClient;
  process: ChildProcess;
  url: string;
}

interface BackendOptions {
  cli?: string;
  model?: string;
  device?: string;
  startupTimeoutMs?: number;
  environment?: NodeJS.ProcessEnv;
}

function commandPath(): string {
  return (
    process.env.TTS_NEURAL_CLI ?? join(homedir(), ".local/share/tts-qwen3/.venv/bin/qwen-tts-demo")
  );
}

export function qwenArguments(port: number, model = MODEL, device = defaultDevice()): string[] {
  return [
    model,
    "--ip",
    HOST,
    "--port",
    String(port),
    "--device",
    device,
    "--dtype",
    "bfloat16",
    "--no-flash-attn",
    "--no-share",
    "--concurrency",
    "1",
  ];
}

function defaultDevice(): string {
  return process.platform === "darwin" && process.arch === "arm64" ? "mps" : "cpu";
}

function listening(server: Server): Promise<void> {
  return new Promise<void>((resolveListen, reject) => {
    server.once("error", reject);
    server.listen(0, HOST, resolveListen);
  });
}

function closed(server: Server): Promise<void> {
  return new Promise<void>((resolveClose, reject) => {
    server.close((error) => {
      if (error) reject(error);
      else resolveClose();
    });
  });
}

async function freePort(): Promise<number> {
  const server = createServer();
  await listening(server);
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("Could not reserve a local port for Qwen TTS");
  const port = address.port;
  await closed(server);
  return port;
}

export function backendEnvironment(overrides: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  const environment = { ...process.env, ...overrides };
  const offline = environment.TTS_ONLINE === "1" ? "0" : "1";
  return { ...environment, HF_HUB_OFFLINE: offline, TRANSFORMERS_OFFLINE: offline };
}

/** The Hugging Face cache folders to look in, once each. */
function cacheDirectories(environment: NodeJS.ProcessEnv): string[] {
  const home = environment.HF_HOME ?? join(homedir(), ".cache/huggingface");
  const caches = [
    environment.HF_HUB_CACHE,
    environment.HUGGINGFACE_HUB_CACHE,
    join(home, "hub"),
  ].filter((value): value is string => Boolean(value));
  return [...new Set(caches)];
}

/** The snapshot folders one cache holds of `model`. */
function snapshotsIn(cache: string, model: string): string[] {
  const root = join(cache, `models--${model.replaceAll("/", "--")}`, "snapshots");
  try {
    return readdirSync(root, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => join(root, entry.name));
  } catch {
    return [];
  }
}

function isComplete(snapshot: string): boolean {
  return (
    existsSync(join(snapshot, "config.json")) && existsSync(join(snapshot, "model.safetensors"))
  );
}

export function resolveModelCheckpoint(
  model: string,
  environment: NodeJS.ProcessEnv = process.env,
): string {
  if (existsSync(model)) return resolve(model);
  if (environment.TTS_ONLINE === "1") return model;

  const [newest] = cacheDirectories(environment)
    .flatMap((cache) => snapshotsIn(cache, model))
    .filter(isComplete)
    .toSorted((left, right) => statSync(right).mtimeMs - statSync(left).mtimeMs);
  if (newest) return newest;
  throw new Error(
    `Qwen model ${model} is not cached locally; install its weights first, or set TTS_ONLINE=1 to allow download.`,
  );
}

function errorTail(output: string): string {
  const trimmed = output.trim();
  return trimmed ? `\n${trimmed.slice(-3000)}` : "";
}

function hasExited(child: ChildProcess): boolean {
  return child.exitCode !== null || child.signalCode !== null;
}

/** The options of a start over the environment over the defaults; fails when the CLI cannot run. */
function backendSettings(options: BackendOptions) {
  const cli = options.cli ?? commandPath();
  const model = resolveModelCheckpoint(
    options.model ?? process.env.QWEN_TTS_MODEL ?? MODEL,
    options.environment,
  );
  const device = options.device ?? process.env.TTS_DEVICE ?? defaultDevice();
  const startupTimeoutMs =
    options.startupTimeoutMs ??
    Number(process.env.QWEN_TTS_STARTUP_TIMEOUT_MS ?? DEFAULT_STARTUP_TIMEOUT_MS);
  try {
    accessSync(cli, constants.X_OK);
  } catch {
    throw new Error(
      `Qwen TTS CLI is not executable: ${cli}. Install qwen-tts in the local Qwen environment.`,
    );
  }
  return { cli, model, device, startupTimeoutMs };
}

/** A server that is starting: the child, where it will listen, and what to watch while it loads. */
interface Launch {
  child: ChildProcess;
  url: string;
  startupTimeoutMs: number;
  /** Resolves with the error if the child could not be started; never rejects. */
  failed: Promise<Error>;
  /** The last 8000 characters the child printed to stderr: until its stream ends, or until `stopReading` fires. */
  stderr: Promise<string>;
  /** Fires to end the reading of stderr with the text read so far, when the stream is held open. */
  stopReading: AbortController;
}

/** Reads the chunks until the stream ends or fails, or `stop` fires; gives the last 8000 characters read. */
async function readTail(
  chunks: AsyncIterator<unknown>,
  stop: Promise<null>,
  tail = "",
): Promise<string> {
  const step: IteratorResult<unknown> | null = await Promise.race([chunks.next(), stop]).catch(
    () => null,
  );
  if (step === null || step.done) return tail;
  return readTail(chunks, stop, (tail + String(step.value)).slice(-8000));
}

/** The last 8000 characters of the child's stderr; the stream is read all the time so the child never blocks. */
function stderrTail(child: ChildProcess, stopReading: AbortSignal): Promise<string> {
  const stream = child.stderr;
  if (!stream) return Promise.resolve("");
  return readTail(
    stream[Symbol.asyncIterator](),
    once(stopReading, "abort").then(() => null),
  );
}

/** Ends the reading of stderr and releases the pipe, so a process holding it open cannot hold this one. */
function cutOutput(launch: Launch): Promise<string> {
  launch.stopReading.abort();
  launch.child.stderr?.destroy();
  return launch.stderr;
}

/** The error of a start that has already failed; undefined while it has not. */
function startError(failed: Promise<Error>): Promise<Error | undefined> {
  return Promise.race([failed, Promise.resolve(undefined)]);
}

/** Stops the child and fails the start with `reason`, and with the end of the child's output if asked. */
async function abortStart(launch: Launch, reason: string, withOutput: boolean): Promise<never> {
  await stopQwenBackend({ process: launch.child });
  const output = withOutput
    ? await Promise.race([
        launch.stderr,
        delay(OUTPUT_WAIT_MS, undefined, { ref: false }).then(() => cutOutput(launch)),
      ])
    : "";
  throw new Error(reason + errorTail(output));
}

/** The Gradio client once the local server answers, or undefined while it does not. */
async function connectIfReady(url: string): Promise<GradioClient | undefined> {
  try {
    const response = await fetch(`${url}/config`, { signal: AbortSignal.timeout(1000) });
    return response.ok ? await connectGradio(url) : undefined;
  } catch {
    // The model can take several minutes to load before Gradio starts listening.
    return undefined;
  }
}

/** Asks every 250 ms until the server answers; stops the start on a spawn error, an early exit or the timeout. */
async function awaitServer(launch: Launch, startedAt: number): Promise<GradioClient> {
  const { child, url, startupTimeoutMs } = launch;
  // Written so that a NaN limit (QWEN_TTS_STARTUP_TIMEOUT_MS=abc) counts as passed, not as never reached.
  if (!(Date.now() - startedAt < startupTimeoutMs)) {
    const reason = `Timed out after ${startupTimeoutMs} ms waiting for the local Qwen TTS server.`;
    return abortStart(launch, reason, true);
  }
  const spawnError = await startError(launch.failed);
  if (spawnError)
    return abortStart(launch, `Could not start Qwen TTS CLI: ${spawnError.message}`, false);
  if (hasExited(child))
    return abortStart(launch, "Qwen TTS CLI exited before its local server was ready.", true);
  const outcome = await Promise.race([connectIfReady(url), launch.failed]);
  if (outcome instanceof Error)
    return abortStart(launch, `Could not start Qwen TTS CLI: ${outcome.message}`, false);
  if (outcome) return outcome;
  await delay(250);
  return awaitServer(launch, startedAt);
}

export async function startQwenBackend(options: BackendOptions = {}): Promise<QwenBackend> {
  const { cli, model, device, startupTimeoutMs } = backendSettings(options);
  const port = await freePort();
  const url = `http://${HOST}:${port}`;
  const child = spawn(cli, qwenArguments(port, model, device), {
    env: backendEnvironment(options.environment),
    stdio: ["ignore", "ignore", "pipe"],
  });
  const failed = once(child, "error").then(([error]: unknown[]) =>
    error instanceof Error ? error : new Error(String(error)),
  );
  const stopReading = new AbortController();
  const stderr = stderrTail(child, stopReading.signal);
  const launch = { child, url, startupTimeoutMs, failed, stderr, stopReading };
  const client = await awaitServer(launch, Date.now());
  return { client, process: child, url };
}

function whenClosed(child: ChildProcess): Promise<void> {
  return new Promise<void>((resolveClose) => {
    child.once("close", () => {
      resolveClose();
    });
  });
}

export async function stopQwenBackend(backend: {
  process: ChildProcess;
  client?: GradioClient;
}): Promise<void> {
  backend.client?.close();
  const child = backend.process;
  if (hasExited(child)) return;
  child.kill("SIGTERM");
  await Promise.race([whenClosed(child), delay(5000)]);
  if (!hasExited(child)) {
    child.kill("SIGKILL");
    await whenClosed(child);
  }
}
