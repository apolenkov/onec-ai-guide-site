// Finds the local Qwen TTS weights in the Hugging Face caches; a download is allowed only with TTS_ONLINE=1.
import { existsSync, readdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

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
