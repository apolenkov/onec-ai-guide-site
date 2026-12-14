/** One wav per spoken line through the official local Qwen3-TTS Gradio demo. */
import * as gradio from "@gradio/client";
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import {
  accessSync,
  constants,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const MODEL = "Qwen/Qwen3-TTS-12Hz-1.7B-Base";
const HOST = "127.0.0.1";
const DEFAULT_STARTUP_TIMEOUT_MS = 10 * 60 * 1000;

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
    hasMethods(value, ["handle_file"]) &&
    isRecord(value) &&
    hasMethods(value.Client, ["connect"])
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
    throw new Error(
      "@gradio/client returned a client without view_api, predict or close",
    );
  return client;
}

export interface QwenBackend {
  client: GradioClient;
  process: ChildProcess;
  url: string;
  stderr: () => string;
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
    process.env.TTS_NEURAL_CLI ??
    join(homedir(), ".local/share/tts-qwen3/.venv/bin/qwen-tts-demo")
  );
}

export function qwenArguments(
  port: number,
  model = MODEL,
  device = defaultDevice(),
): string[] {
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
  return process.platform === "darwin" && process.arch === "arm64"
    ? "mps"
    : "cpu";
}

async function freePort(): Promise<number> {
  const net = await import("node:net");
  const server = net.createServer();
  await new Promise<void>((resolveListen, reject) => {
    server.once("error", reject);
    server.listen(0, HOST, resolveListen);
  });
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("Could not reserve a local port for Qwen TTS");
  const port = address.port;
  await new Promise<void>((resolveClose, reject) =>
    server.close((error) => (error ? reject(error) : resolveClose())),
  );
  return port;
}

export function backendEnvironment(
  overrides: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  const environment = { ...process.env, ...overrides };
  if (environment.TTS_ONLINE !== "1") {
    environment.HF_HUB_OFFLINE = "1";
    environment.TRANSFORMERS_OFFLINE = "1";
  } else {
    environment.HF_HUB_OFFLINE = "0";
    environment.TRANSFORMERS_OFFLINE = "0";
  }
  return environment;
}

export function resolveModelCheckpoint(
  model: string,
  environment: NodeJS.ProcessEnv = process.env,
): string {
  if (existsSync(model)) return resolve(model);
  if (environment.TTS_ONLINE === "1") return model;

  const repoDirectory = `models--${model.replaceAll("/", "--")}`;
  const home = environment.HF_HOME ?? join(homedir(), ".cache/huggingface");
  const caches = [
    environment.HF_HUB_CACHE,
    environment.HUGGINGFACE_HUB_CACHE,
    join(home, "hub"),
  ].filter((value): value is string => Boolean(value));
  const snapshots = [...new Set(caches)].flatMap((cache) => {
    const root = join(cache, repoDirectory, "snapshots");
    try {
      return readdirSync(root, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => join(root, entry.name));
    } catch {
      return [];
    }
  });
  const complete = snapshots.filter(
    (snapshot) =>
      existsSync(join(snapshot, "config.json")) &&
      existsSync(join(snapshot, "model.safetensors")),
  );
  complete.sort(
    (left, right) => statSync(right).mtimeMs - statSync(left).mtimeMs,
  );
  if (complete[0]) return complete[0];
  throw new Error(
    `Qwen model ${model} is not cached locally; install its weights first, or set TTS_ONLINE=1 to allow download.`,
  );
}

function errorTail(output: string): string {
  const trimmed = output.trim();
  return trimmed ? `\n${trimmed.slice(-3000)}` : "";
}

export async function startQwenBackend(
  options: BackendOptions = {},
): Promise<QwenBackend> {
  const cli = options.cli ?? commandPath();
  const model = resolveModelCheckpoint(
    options.model ?? process.env.QWEN_TTS_MODEL ?? MODEL,
    options.environment,
  );
  const device = options.device ?? process.env.TTS_DEVICE ?? defaultDevice();
  const startupTimeoutMs =
    options.startupTimeoutMs ??
    Number(
      process.env.QWEN_TTS_STARTUP_TIMEOUT_MS ?? DEFAULT_STARTUP_TIMEOUT_MS,
    );
  try {
    accessSync(cli, constants.X_OK);
  } catch {
    throw new Error(
      `Qwen TTS CLI is not executable: ${cli}. Install qwen-tts in the local Qwen environment.`,
    );
  }

  const port = await freePort();
  const url = `http://${HOST}:${port}`;
  const child = spawn(cli, qwenArguments(port, model, device), {
    env: backendEnvironment(options.environment),
    stdio: ["ignore", "ignore", "pipe"],
  });
  let output = "";
  let spawnError: Error | undefined;
  child.on("error", (error) => {
    spawnError = error;
  });
  child.stderr?.on("data", (chunk: Buffer) => {
    output = (output + chunk.toString()).slice(-8000);
  });

  try {
    const startedAt = Date.now();
    while (Date.now() - startedAt < startupTimeoutMs) {
      if (spawnError)
        throw new Error(`Could not start Qwen TTS CLI: ${spawnError.message}`);
      if (child.exitCode !== null || child.signalCode !== null) {
        throw new Error(
          `Qwen TTS CLI exited before its local server was ready.${errorTail(output)}`,
        );
      }
      try {
        const response = await fetch(`${url}/config`, {
          signal: AbortSignal.timeout(1000),
        });
        if (response.ok) {
          const client = await connectGradio(url);
          return { client, process: child, url, stderr: () => output };
        }
      } catch {
        // The model can take several minutes to load before Gradio starts listening.
      }
      await delay(250);
    }
    throw new Error(
      `Timed out after ${startupTimeoutMs} ms waiting for the local Qwen TTS server.${errorTail(output)}`,
    );
  } catch (error) {
    await stopQwenBackend({ process: child });
    throw error;
  }
}

export async function stopQwenBackend(backend: {
  process: ChildProcess;
  client?: GradioClient;
}): Promise<void> {
  backend.client?.close();
  const child = backend.process;
  if (child.exitCode !== null || child.signalCode !== null) return;
  child.kill("SIGTERM");
  await Promise.race([
    new Promise<void>((resolveClose) =>
      child.once("close", () => resolveClose()),
    ),
    delay(5000),
  ]);
  if (child.exitCode === null && child.signalCode === null) {
    child.kill("SIGKILL");
    await new Promise<void>((resolveClose) =>
      child.once("close", () => resolveClose()),
    );
  }
}

function readLines(file: string): string[] {
  return readFileSync(file, "utf8")
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean);
}

function usage(): never {
  console.error(
    "Usage: node tts-neural.ts OUTDIR SPOKEN.txt REF.wav REF.txt [--dry-run]",
  );
  process.exit(1);
}

/** The voice-clone endpoint named in the answer of `view_api()`. */
export function endpointName(api: unknown): string {
  const namedEndpoints =
    isRecord(api) && isRecord(api.named_endpoints) ? api.named_endpoints : {};
  const endpoint = Object.keys(namedEndpoints).find(
    (name) => name.replace(/^\//u, "") === "run_voice_clone",
  );
  if (!endpoint)
    throw new Error(
      "The local Qwen Gradio demo does not expose run_voice_clone",
    );
  return endpoint;
}

async function outputWav(result: unknown, baseUrl: string): Promise<Buffer> {
  if (!result || typeof result !== "object")
    throw new Error("Qwen TTS returned no audio file");
  const file = result as {
    url?: unknown;
    path?: unknown;
    data?: unknown;
    is_file?: unknown;
  };
  if (typeof file.data === "string" && file.data.startsWith("data:audio/")) {
    return Buffer.from(file.data.slice(file.data.indexOf(",") + 1), "base64");
  }
  const base = new URL(baseUrl);
  let url: URL;
  if (typeof file.url === "string") {
    url = new URL(file.url, base);
  } else if (typeof file.path === "string") {
    url = new URL(`/gradio_api/file=${encodeURIComponent(file.path)}`, base);
  } else {
    throw new Error("Qwen TTS returned an unsupported audio result");
  }
  if (url.hostname !== HOST || url.port !== base.port)
    throw new Error("Qwen TTS returned a non-local audio URL");
  const response = await fetch(url);
  if (!response.ok)
    throw new Error(
      `Could not download local Qwen audio: HTTP ${response.status}`,
    );
  return Buffer.from(await response.arrayBuffer());
}

function sampleRate(wav: Buffer): number {
  if (
    wav.toString("ascii", 0, 4) !== "RIFF" ||
    wav.toString("ascii", 8, 12) !== "WAVE"
  ) {
    throw new Error("Qwen TTS returned an invalid WAV file");
  }
  const rate = wav.readUInt32LE(24);
  if (rate < 8000 || rate > 192000)
    throw new Error(`Qwen TTS returned an invalid sample rate: ${rate}`);
  return rate;
}

export function combineSegments(
  files: string[],
  target: string,
  rate: number,
): void {
  const inputs: string[] = [];
  const tracks: string[] = [];
  for (const [index, file] of files.entries()) {
    inputs.push("-i", file);
    tracks.push(`[${index}:a]`);
    if (index < files.length - 1) {
      const silenceInput = files.length + index;
      inputs.push(
        "-f",
        "lavfi",
        "-t",
        "0.3",
        "-i",
        `anullsrc=r=${rate}:cl=mono`,
      );
      tracks.push(`[${silenceInput}:a]`);
    }
  }
  const concat = `${tracks.join("")}concat=n=${tracks.length}:v=0:a=1[a]`;
  const result = spawnSync(
    "ffmpeg",
    [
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
    ],
    { encoding: "utf8" },
  );
  if (result.error)
    throw new Error(
      `Could not run ffmpeg to combine Qwen segments: ${result.error.message}`,
    );
  if (result.status !== 0)
    throw new Error(
      `ffmpeg could not combine Qwen segments: ${result.stderr.trim()}`,
    );
}

export function splitSentences(line: string): string[] {
  return line
    .split(/(?<=[.!?])\s+/u)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

/** The audio file of a prediction: the first item of its `data`. */
export function predictionAudio(prediction: unknown): unknown {
  if (!isRecord(prediction) || !Array.isArray(prediction.data))
    return undefined;
  const data: unknown[] = prediction.data;
  return data[0];
}

async function main(args: string[]): Promise<void> {
  const dryRun = args.includes("--dry-run");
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
  const lines = readLines(spoken);
  console.log(`${lines.length} lines; local Qwen voice-clone backend`);
  if (dryRun || lines.length === 0) return;

  const referenceText = readFileSync(referenceTextPath, "utf8").trim();
  const output = resolve(out);
  mkdirSync(output, { recursive: true });
  const backend = await startQwenBackend();
  try {
    const endpoint = endpointName(await backend.client.view_api());
    const { handle_file } = gradioModule();
    for (const [index, line] of lines.entries()) {
      const sentences = splitSentences(line);
      const temporaryDirectory = await import("node:fs/promises").then(
        ({ mkdtemp }) => mkdtemp(join(tmpdir(), "qwen-line-")),
      );
      const segmentFiles: string[] = [];
      try {
        for (const [segment, sentence] of sentences.entries()) {
          const prediction = await backend.client.predict(endpoint, [
            handle_file(resolve(referenceWav)),
            referenceText,
            false,
            sentence,
            "Russian",
          ]);
          const wav = await outputWav(predictionAudio(prediction), backend.url);
          if (wav.length < 44)
            throw new Error(
              `Qwen TTS returned a short WAV for line ${index + 1}, segment ${segment + 1}`,
            );
          const segmentFile = join(
            temporaryDirectory,
            `segment-${String(segment + 1).padStart(2, "0")}.wav`,
          );
          segmentFiles.push(segmentFile);
          writeFileSync(segmentFile, wav);
        }
        const name = `${String(index + 1).padStart(2, "0")}.wav`;
        const temporaryFile = join(temporaryDirectory, basename(name));
        const [firstSegment] = segmentFiles;
        if (!firstSegment)
          throw new Error(`Qwen TTS got no sentences for line ${index + 1}`);
        combineSegments(
          segmentFiles,
          temporaryFile,
          sampleRate(readFileSync(firstSegment)),
        );
        renameSync(temporaryFile, join(output, name));
        console.log(
          `${name} generated (${sentences.length} sentence${sentences.length === 1 ? "" : "s"})`,
        );
      } finally {
        rmSync(temporaryDirectory, { recursive: true, force: true });
      }
    }
  } finally {
    await stopQwenBackend(backend);
  }
}

if (import.meta.main) {
  main(process.argv.slice(2)).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
