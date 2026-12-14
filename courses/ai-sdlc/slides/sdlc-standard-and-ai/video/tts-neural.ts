/** One wav per spoken line through the official local Qwen3-TTS Gradio demo. */
import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import {
  accessSync,
  constants,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { mkdtemp } from "node:fs/promises";
import { createServer, type Server } from "node:net";
import { homedir, tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import * as gradio from "@gradio/client";

import { inSequence } from "../../sequence.ts";

const MODEL = "Qwen/Qwen3-TTS-12Hz-1.7B-Base";
const HOST = "127.0.0.1";
const DEFAULT_STARTUP_TIMEOUT_MS = 10 * 60 * 1000;
/** How long the end of the child's output is waited for when a start fails. */
const OUTPUT_WAIT_MS = 2000;

/**
 * The part of the Gradio JS client this wrapper uses. The typings of @gradio/client do not resolve under
 * NodeNext (their relative imports have no file extensions), so the shape is declared here and checked at
 * run time before use.
 */
export interface GradioClient {
  view_api(): Promise<unknown>;
  predict(endpoint: string, data: unknown[]): Promise<unknown>;
  close(): void;
}
interface GradioModule {
  Client: { connect(url: string): Promise<unknown> };
  handle_file: (path: string) => unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function hasMethods(value: unknown, names: readonly string[]): boolean {
  if (typeof value !== "function" && !isRecord(value)) return false;
  return names.every((name) => typeof Reflect.get(value, name) === "function");
}

function isGradioModule(value: unknown): value is GradioModule {
  return (
    hasMethods(value, ["handle_file"]) && isRecord(value) && hasMethods(value.Client, ["connect"])
  );
}

export function isGradioClient(value: unknown): value is GradioClient {
  return hasMethods(value, ["view_api", "predict", "close"]);
}

function gradioModule(): GradioModule {
  const loaded: unknown = gradio;
  if (!isGradioModule(loaded))
    throw new Error("@gradio/client has no Client.connect or handle_file");
  return loaded;
}

async function connectGradio(url: string): Promise<GradioClient> {
  const client = await gradioModule().Client.connect(url);
  if (!isGradioClient(client))
    throw new Error("@gradio/client returned a client without view_api, predict or close");
  return client;
}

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
  /** The last 8000 characters the child printed to stderr; an unreadable stream gives an empty text. */
  stderr: Promise<string>;
}

/** The last 8000 characters of the child's stderr, once the stream ends; the stream is read all the time. */
function stderrTail(child: ChildProcess): Promise<string> {
  const stream = child.stderr;
  if (!stream) return Promise.resolve("");
  return stream
    .reduce((tail: string, chunk: Buffer) => (tail + chunk.toString()).slice(-8000), "")
    .catch(() => "");
}

/** The error of a start that has already failed; undefined while it has not. */
function startError(failed: Promise<Error>): Promise<Error | undefined> {
  return Promise.race([failed, Promise.resolve(undefined)]);
}

/** Stops the child and fails the start with `reason`, and with the end of the child's output if asked. */
async function abortStart(launch: Launch, reason: string, withOutput: boolean): Promise<never> {
  await stopQwenBackend({ process: launch.child });
  const output = withOutput
    ? await Promise.race([launch.stderr, delay(OUTPUT_WAIT_MS, "", { ref: false })])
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
  if (Date.now() - startedAt >= startupTimeoutMs) {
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
  const launch = { child, url, startupTimeoutMs, failed, stderr: stderrTail(child) };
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

function readLines(file: string): string[] {
  return readFileSync(file, "utf8")
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean);
}

function usage(): never {
  console.error("Usage: npm run tts:onec -- OUTDIR SPOKEN.txt REF.wav REF.txt [--dry-run]");
  process.exit(1);
}

/** The voice-clone endpoint named in the answer of `view_api()`. */
export function endpointName(api: unknown): string {
  const namedEndpoints = isRecord(api) && isRecord(api.named_endpoints) ? api.named_endpoints : {};
  const endpoint = Object.keys(namedEndpoints).find(
    (name) => name.replace(/^\//u, "") === "run_voice_clone",
  );
  if (!endpoint) throw new Error("The local Qwen Gradio demo does not expose run_voice_clone");
  return endpoint;
}

/** Where the audio file of a prediction lives: its own address, or a path on the local server. */
function audioUrl(file: Record<string, unknown>, base: URL): URL {
  if (typeof file.url === "string") return new URL(file.url, base);
  if (typeof file.path === "string")
    return new URL(`/gradio_api/file=${encodeURIComponent(file.path)}`, base);
  throw new Error("Qwen TTS returned an unsupported audio result");
}

async function outputWav(result: unknown, baseUrl: string): Promise<Buffer> {
  if (!isRecord(result)) throw new Error("Qwen TTS returned no audio file");
  if (typeof result.data === "string" && result.data.startsWith("data:audio/")) {
    return Buffer.from(result.data.slice(result.data.indexOf(",") + 1), "base64");
  }
  const base = new URL(baseUrl);
  const url = audioUrl(result, base);
  if (url.hostname !== HOST || url.port !== base.port)
    throw new Error("Qwen TTS returned a non-local audio URL");
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not download local Qwen audio: HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

function sampleRate(wav: Buffer): number {
  if (wav.toString("ascii", 0, 4) !== "RIFF" || wav.toString("ascii", 8, 12) !== "WAVE") {
    throw new Error("Qwen TTS returned an invalid WAV file");
  }
  const rate = wav.readUInt32LE(24);
  if (rate < 8000 || rate > 192000)
    throw new Error(`Qwen TTS returned an invalid sample rate: ${rate}`);
  return rate;
}

/** The ffmpeg arguments that join the files into one wav, with 0.3 s of silence inputs between them. */
function combineArguments(files: string[], target: string, rate: number): string[] {
  const inputs = files.flatMap((file, index) => [
    "-i",
    file,
    ...(index < files.length - 1
      ? ["-f", "lavfi", "-t", "0.3", "-i", `anullsrc=r=${rate}:cl=mono`]
      : []),
  ]);
  const tracks = files.flatMap((_file, index) => [
    `[${index}:a]`,
    ...(index < files.length - 1 ? [`[${files.length + index}:a]`] : []),
  ]);
  const concat = `${tracks.join("")}concat=n=${tracks.length}:v=0:a=1[a]`;
  return [
    "-nostdin",
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    ...inputs,
    "-filter_complex",
    concat,
    "-map",
    "[a]",
    "-c:a",
    "pcm_s16le",
    target,
  ];
}

export function combineSegments(files: string[], target: string, rate: number): void {
  const result = spawnSync("ffmpeg", combineArguments(files, target, rate), { encoding: "utf8" });
  if (result.error)
    throw new Error(`Could not run ffmpeg to combine Qwen segments: ${result.error.message}`);
  if (result.status !== 0)
    throw new Error(`ffmpeg could not combine Qwen segments: ${result.stderr.trim()}`);
}

export function splitSentences(line: string): string[] {
  return line
    .split(/(?<=[.!?])\s+/u)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

/** The audio file of a prediction: the first item of its `data`. */
export function predictionAudio(prediction: unknown): unknown {
  if (!isRecord(prediction) || !Array.isArray(prediction.data)) return undefined;
  const data: unknown[] = prediction.data;
  return data[0];
}

/** What the arguments of the command line name. */
interface Job {
  out: string;
  spoken: string;
  referenceWav: string;
  referenceTextPath: string;
}

/** Reads `OUTDIR SPOKEN.txt REF.wav REF.txt [--dry-run]`; prints the usage and stops when they do not fit. */
function parseJob(args: string[]): { dryRun: boolean; job: Job } {
  const positional = args.filter((argument) => argument !== "--dry-run");
  const [out, spoken, referenceWav, referenceTextPath, ...extra] = positional;
  if (
    out === undefined ||
    spoken === undefined ||
    referenceWav === undefined ||
    referenceTextPath === undefined ||
    extra.length > 0
  )
    usage();
  return {
    dryRun: args.includes("--dry-run"),
    job: { out, spoken, referenceWav, referenceTextPath },
  };
}

/** What a line needs to be spoken: the running server, its endpoint, the voice sample and the target folder. */
interface Synthesis {
  backend: QwenBackend;
  endpoint: string;
  handleFile: GradioModule["handle_file"];
  referenceWav: string;
  referenceText: string;
  output: string;
}

/** One sentence as wav bytes, in the voice of the sample. */
async function speak(synthesis: Synthesis, sentence: string): Promise<Buffer> {
  const { backend, endpoint, handleFile, referenceWav, referenceText } = synthesis;
  const prediction = await backend.client.predict(endpoint, [
    handleFile(resolve(referenceWav)),
    referenceText,
    false,
    sentence,
    "Russian",
  ]);
  return outputWav(predictionAudio(prediction), backend.url);
}

/** Where the sentences of line number `index` are written, one wav each. */
interface Segments {
  index: number;
  sentences: string[];
  directory: string;
}

/** Speaks the sentences one after another and writes each as segment-NN.wav; returns the files. */
async function writeSegments(synthesis: Synthesis, segments: Segments): Promise<string[]> {
  const { index, sentences, directory } = segments;
  return inSequence(sentences, async (sentence, segment) => {
    const wav = await speak(synthesis, sentence);
    if (wav.length < 44)
      throw new Error(
        `Qwen TTS returned a short WAV for line ${index + 1}, segment ${segment + 1}`,
      );
    const segmentFile = join(directory, `segment-${String(segment + 1).padStart(2, "0")}.wav`);
    writeFileSync(segmentFile, wav);
    return segmentFile;
  });
}

/** Speaks one line sentence by sentence and writes NN.wav, joined from the sentences, to the target folder. */
async function synthesizeLine(synthesis: Synthesis, line: string, index: number): Promise<void> {
  const sentences = splitSentences(line);
  const directory = await mkdtemp(join(tmpdir(), "qwen-line-"));
  try {
    const segmentFiles = await writeSegments(synthesis, { index, sentences, directory });
    const name = `${String(index + 1).padStart(2, "0")}.wav`;
    const temporaryFile = join(directory, basename(name));
    const [firstSegment] = segmentFiles;
    if (!firstSegment) throw new Error(`Qwen TTS got no sentences for line ${index + 1}`);
    combineSegments(segmentFiles, temporaryFile, sampleRate(readFileSync(firstSegment)));
    renameSync(temporaryFile, join(synthesis.output, name));
    console.log(
      `${name} generated (${sentences.length} sentence${sentences.length === 1 ? "" : "s"})`,
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

async function main(args: string[]): Promise<void> {
  const { dryRun, job } = parseJob(args);
  const lines = readLines(job.spoken);
  console.log(`${lines.length} lines; local Qwen voice-clone backend`);
  if (dryRun || lines.length === 0) return;

  const referenceText = readFileSync(job.referenceTextPath, "utf8").trim();
  const output = resolve(job.out);
  mkdirSync(output, { recursive: true });
  const backend = await startQwenBackend();
  try {
    const endpoint = endpointName(await backend.client.view_api());
    const { handle_file: handleFile } = gradioModule();
    const synthesis = {
      backend,
      endpoint,
      handleFile,
      referenceWav: job.referenceWav,
      referenceText,
      output,
    };
    await inSequence(lines, (line, index) => synthesizeLine(synthesis, line, index));
  } finally {
    await stopQwenBackend(backend);
  }
}

/** Runs `main`; the exit code is 0 when it finished and 1 when it failed, after the message of the failure. */
async function exitCode(args: string[]): Promise<number> {
  try {
    await main(args);
    return 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
}

if (import.meta.main) {
  const code = await exitCode(process.argv.slice(2));
  process.stdout.write("", () => process.exit(code));
}
