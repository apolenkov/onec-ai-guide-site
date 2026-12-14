/**
 * The Gradio side of tts-neural.ts: the shape of the Gradio JS client, the connection to the local demo and
 * the reading of its answers (endpoint, audio of a prediction, the wav file on the local server).
 */
import * as gradio from "@gradio/client";

/** The address the Qwen demo listens on and the only one its audio is fetched from. */
export const HOST = "127.0.0.1";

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
export interface GradioModule {
  Client: { connect(url: string): Promise<unknown> };
  handle_file: (path: string) => unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function hasMethods(value: unknown, names: readonly string[]): boolean {
  if (typeof value !== "function" && !isRecord(value)) return false;
  return names.every((name) => {
    const member: unknown = Reflect.get(value, name);
    return typeof member === "function";
  });
}

function isGradioModule(value: unknown): value is GradioModule {
  return (
    hasMethods(value, ["handle_file"]) && isRecord(value) && hasMethods(value.Client, ["connect"])
  );
}

export function isGradioClient(value: unknown): value is GradioClient {
  return hasMethods(value, ["view_api", "predict", "close"]);
}

export function gradioModule(): GradioModule {
  const loaded: unknown = gradio;
  if (!isGradioModule(loaded))
    throw new Error("@gradio/client has no Client.connect or handle_file");
  return loaded;
}

export async function connectGradio(url: string): Promise<GradioClient> {
  const client = await gradioModule().Client.connect(url);
  if (!isGradioClient(client))
    throw new Error("@gradio/client returned a client without view_api, predict or close");
  return client;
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

export async function outputWav(result: unknown, baseUrl: string): Promise<Buffer> {
  if (!isRecord(result)) throw new Error("Qwen TTS returned no audio file");
  if (typeof result.data === "string" && result.data.startsWith("data:audio/")) {
    return Buffer.from(result.data.slice(result.data.indexOf(",") + 1), "base64");
  }
  const base = new URL(baseUrl);
  const url = audioUrl(result, base);
  if (url.hostname !== HOST || url.port !== base.port)
    throw new Error("Qwen TTS returned a non-local audio URL");
  const response = await fetch(url);
  if (!response.ok)
    throw new Error(`Could not download local Qwen audio: HTTP ${String(response.status)}`);
  return Buffer.from(await response.arrayBuffer());
}

/** The audio file of a prediction: the first item of its `data`. */
export function predictionAudio(prediction: unknown): unknown {
  if (!isRecord(prediction) || !Array.isArray(prediction.data)) return undefined;
  const data: unknown[] = prediction.data;
  return data[0];
}
