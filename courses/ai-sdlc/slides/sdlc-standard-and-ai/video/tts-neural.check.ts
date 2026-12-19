// Contract checks of tts-neural.ts with synthetic programs: CLI arguments, model cache, start and stop, no live voice.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import { isRecord } from "../../../../../tools/diagrams/shape.ts";
import {
  backendEnvironment,
  combineSegments,
  qwenArguments,
  resolveModelCheckpoint,
  splitSentences,
  startQwenBackend,
  stopQwenBackend,
} from "./tts-neural.ts";

const temporary = mkdtempSync(join(tmpdir(), "qwen-contract-test-"));

/** A report one synthetic program wrote; the fields are checked before the test reads them. */
interface Report {
  args: string[];
  ip?: string;
  offline?: string;
  transformersOffline?: string;
  config?: string;
  mode?: number;
}

type TextField = "ip" | "offline" | "transformersOffline" | "config";

function readReport(path: string): Report {
  const value: unknown = JSON.parse(readFileSync(path, "utf8"));
  assert.ok(isRecord(value), path);
  const field = (name: string): unknown => value[name];
  const text = (name: TextField): Partial<Record<TextField, string>> => {
    const found = field(name);
    return typeof found === "string" ? { [name]: found } : {};
  };
  const args = field("args");
  assert.ok(Array.isArray(args) && args.every((arg) => typeof arg === "string"), `${path}: args`);
  const mode = field("mode");
  return {
    args,
    ...text("ip"),
    ...text("offline"),
    ...text("transformersOffline"),
    ...text("config"),
    ...(typeof mode === "number" ? { mode } : {}),
  };
}
after(() => {
  rmSync(temporary, { recursive: true, force: true });
});

/** A folder that looks like a cached model, so a start never looks in the real model cache. */
function syntheticModel(): string {
  const model = join(temporary, "synthetic-model");
  mkdirSync(model, { recursive: true });
  writeFileSync(join(model, "config.json"), "{}");
  writeFileSync(join(model, "model.safetensors"), "synthetic fixture");
  return model;
}

function syntheticCli(mode: "ready" | "error" | "timeout" | "held") {
  const file = join(temporary, `synthetic-${mode}.mjs`);
  const report = join(temporary, `${mode}.json`);
  const source = `#!/usr/bin/env node
import { createServer } from "node:http";
import { writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
const args = process.argv.slice(2);
const ip = args[args.indexOf("--ip") + 1];
const port = Number(args[args.indexOf("--port") + 1]);
writeFileSync(${JSON.stringify(report)}, JSON.stringify({ args, ip, port, offline: process.env.HF_HUB_OFFLINE, transformersOffline: process.env.TRANSFORMERS_OFFLINE }));
if (${JSON.stringify(mode)} === "error") { console.error("synthetic startup failure"); process.exit(23); }
if (${JSON.stringify(mode)} === "held") {
  console.error("synthetic weights missing");
  spawn(process.execPath, ["-e", "setTimeout(() => {}, 5000)"], { stdio: ["ignore", "ignore", "inherit"], detached: true }).unref();
  process.exit(23);
}
if (${JSON.stringify(mode)} === "ready") {
  createServer((req, res) => {
    if (req.url === "/config") { res.setHeader("content-type", "application/json"); res.end(JSON.stringify({ root: "http://127.0.0.1:" + port, dependencies: [], version: "6.17.0", protocol: "sse_v3" })); return; }
    if (req.url?.startsWith("/info")) { res.setHeader("content-type", "application/json"); res.end(JSON.stringify({ named_endpoints: {}, unnamed_endpoints: {} })); return; }
    res.statusCode = 404; res.end();
  }).listen(port, ip);
}
if (${JSON.stringify(mode)} === "timeout") setInterval(() => {}, 1000);
`;
  writeFileSync(file, source);
  chmodSync(file, 0o700);
  return { file, report };
}

test("builds official local CLI args with loopback binding and one worker", () => {
  assert.deepEqual(qwenArguments(4242, "local/model", "cpu"), [
    "local/model",
    "--ip",
    "127.0.0.1",
    "--port",
    "4242",
    "--device",
    "cpu",
    "--dtype",
    "bfloat16",
    "--no-flash-attn",
    "--no-share",
    "--concurrency",
    "1",
  ]);
  assert.equal(backendEnvironment({ HF_HUB_OFFLINE: "0" }).HF_HUB_OFFLINE, "1");
  assert.equal(backendEnvironment({ TTS_ONLINE: "1", HF_HUB_OFFLINE: "0" }).HF_HUB_OFFLINE, "0");
});

test("resolves cached model snapshots locally and only permits a remote ID when explicitly online", () => {
  const cache = join(temporary, "hf-cache");
  const snapshot = join(cache, "models--Synthetic--Tiny", "snapshots", "revision");
  mkdirSync(snapshot, { recursive: true });
  writeFileSync(join(snapshot, "config.json"), "{}");
  writeFileSync(join(snapshot, "model.safetensors"), "synthetic fixture");
  assert.equal(resolveModelCheckpoint("Synthetic/Tiny", { HF_HUB_CACHE: cache }), snapshot);
  assert.throws(
    () => resolveModelCheckpoint("Synthetic/Missing", { HF_HUB_CACHE: cache }),
    /not cached locally/,
  );
  assert.equal(
    resolveModelCheckpoint("Synthetic/Missing", { TTS_ONLINE: "1" }),
    "Synthetic/Missing",
  );
});

/** Writes a 0.2 s sine tone as a 24 kHz mono wav with ffmpeg. */
function writeSineWav(target: string): void {
  const generated = spawnSync(
    "ffmpeg",
    [
      "-nostdin",
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-f",
      "lavfi",
      "-i",
      "sine=frequency=440:duration=0.2",
      "-ar",
      "24000",
      "-ac",
      "1",
      "-c:a",
      "pcm_s16le",
      target,
    ],
    { encoding: "utf8" },
  );
  assert.equal(generated.status, 0, generated.stderr);
}

/** What ffprobe prints as the duration of a file, in seconds. */
function probeDuration(path: string): string {
  const probe = spawnSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      path,
    ],
    { encoding: "utf8" },
  );
  assert.equal(probe.status, 0, probe.stderr);
  return probe.stdout;
}

test("splits sentence boundaries and combines synthetic segments with 0.3 seconds silence", () => {
  assert.deepEqual(splitSentences("Первая фраза. Вторая фраза! Третья?"), [
    "Первая фраза.",
    "Вторая фраза!",
    "Третья?",
  ]);
  const first = join(temporary, "first.wav");
  const second = join(temporary, "second.wav");
  const combined = join(temporary, "combined.wav");
  [first, second].forEach((target) => {
    writeSineWav(target);
  });
  combineSegments([first, second], combined, 24000);
  const duration = probeDuration(combined);
  assert.ok(Math.abs(Number(duration.trim()) - 0.7) < 0.02, duration);
});

test("launches a synthetic subprocess with offline environment and terminates only it", async () => {
  const cli = syntheticCli("ready");
  const model = syntheticModel();
  const backend = await startQwenBackend({
    cli: cli.file,
    model,
    device: "cpu",
    startupTimeoutMs: 3000,
  });
  try {
    const invocation = readReport(cli.report);
    assert.equal(invocation.ip, "127.0.0.1");
    assert.equal(invocation.offline, "1");
    assert.equal(invocation.transformersOffline, "1");
    assert.equal(invocation.args[0], model);
    assert.equal(invocation.args[invocation.args.indexOf("--concurrency") + 1], "1");
    assert.equal(new URL(backend.url).hostname, "127.0.0.1");
  } finally {
    const childPid = backend.process.pid;
    await stopQwenBackend(backend);
    assert.equal(backend.process.exitCode !== null || backend.process.signalCode !== null, true);
    assert.ok(childPid);
  }
});

test("reports a CLI startup error and times out a non-listening child cleanly", async () => {
  const failingCli = syntheticCli("error");
  await assert.rejects(
    startQwenBackend({ cli: failingCli.file, model: syntheticModel(), startupTimeoutMs: 1500 }),
    /exited before its local server was ready.*synthetic startup failure/s,
  );

  const timeoutCli = syntheticCli("timeout");
  await assert.rejects(
    startQwenBackend({ cli: timeoutCli.file, model: syntheticModel(), startupTimeoutMs: 2000 }),
    /Timed out after 2000 ms/,
  );
  const invocation = readReport(timeoutCli.report);
  assert.equal(invocation.ip, "127.0.0.1");
});

test(
  "keeps what a failed CLI printed when a child process still holds its stderr open",
  { timeout: 20_000 },
  async () => {
    const cli = syntheticCli("held");
    await assert.rejects(
      startQwenBackend({ cli: cli.file, model: syntheticModel(), startupTimeoutMs: 10_000 }),
      /exited before its local server was ready.*synthetic weights missing/s,
    );
  },
);

test("a startup limit that is NaN or 0 ends the wait at once", { timeout: 20_000 }, async () => {
  const cli = syntheticCli("timeout");
  await assert.rejects(
    startQwenBackend({ cli: cli.file, model: syntheticModel(), startupTimeoutMs: Number.NaN }),
    /Timed out after NaN ms/,
  );
  await assert.rejects(
    startQwenBackend({ cli: cli.file, model: syntheticModel(), startupTimeoutMs: 0 }),
    /Timed out after 0 ms/,
  );
});

/** The message of the error that `startQwenBackend` fails with in a child whose environment has `limit`. */
function startFailureWithLimit(cli: string, limit: string): string {
  const runner = join(temporary, "start-runner.mjs");
  const module = new URL("./tts-neural.ts", import.meta.url).href;
  writeFileSync(
    runner,
    `import { startQwenBackend } from ${JSON.stringify(module)};
try {
  await startQwenBackend({ cli: ${JSON.stringify(cli)}, model: ${JSON.stringify(syntheticModel())} });
  process.stdout.write("started");
} catch (error) {
  process.stdout.write(error instanceof Error ? error.message : String(error));
}
process.exit(0);
`,
  );
  const result = spawnSync(process.execPath, [runner], {
    encoding: "utf8",
    env: { ...process.env, QWEN_TTS_STARTUP_TIMEOUT_MS: limit },
    timeout: 20_000,
  });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

test("QWEN_TTS_STARTUP_TIMEOUT_MS that is not a number ends the wait at once", () => {
  const cli = syntheticCli("timeout");
  assert.match(startFailureWithLimit(cli.file, "abc"), /Timed out after NaN ms/);
});

test("dry-run counts lines without starting Qwen or reading the reference pair", () => {
  const spoken = join(temporary, "spoken.txt");
  writeFileSync(spoken, "Короткая синтетическая фраза.\n\nВторая строка.\n");
  const script = new URL("./tts-neural.ts", import.meta.url).pathname;
  const result = spawnSync(
    process.execPath,
    [script, join(temporary, "out"), spoken, "/not/opened.wav", "/not/opened.txt", "--dry-run"],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /2 lines; local Qwen voice-clone backend/);
});

/** A `curl` that records its arguments and the private config file it was given, then writes "ok". */
function writeFakeCurl(report: string): void {
  const curl = join(temporary, "curl");
  writeFileSync(
    curl,
    `#!/usr/bin/env node
import { writeFileSync, statSync } from "node:fs";
const args = process.argv.slice(2);
const config = args[args.indexOf("--config") + 1];
writeFileSync(${JSON.stringify(report)}, JSON.stringify({ args, config: (await import("node:fs")).readFileSync(config, "utf8"), mode: statSync(config).mode & 0o777 }));
const output = args[args.indexOf("-o") + 1];
writeFileSync(output, "ok");
process.stdout.write("200");
`,
  );
  chmodSync(curl, 0o700);
}

/** Runs `post` from tools/course/tts.ts in a child whose PATH finds the fake curl first; returns what it printed. */
function postThroughFakeCurl(proxy: string): string {
  const runner = join(temporary, "post-runner.mjs");
  const module = new URL("../../../../../tools/course/tts.ts", import.meta.url).href;
  writeFileSync(
    runner,
    `import { post } from ${JSON.stringify(module)};
process.stdout.write(post({ url: "https://example.invalid/endpoint", headers: { Authorization: "Bearer fake-key" }, body: "{}", proxy: ${JSON.stringify(proxy)} }).toString());
`,
  );
  const result = spawnSync(process.execPath, [runner], {
    encoding: "utf8",
    env: { ...process.env, PATH: `${temporary}:${process.env.PATH ?? ""}` },
  });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

test("proxy credentials stay in the private curl config, not argv", () => {
  const report = join(temporary, "curl-invocation.json");
  writeFakeCurl(report);
  const proxy = "http://proxy-user:proxy-password@127.0.0.1:19081";
  assert.equal(postThroughFakeCurl(proxy), "ok");
  const invocation = readReport(report);
  assert.equal(invocation.mode, 0o600);
  assert.match(
    invocation.config ?? "",
    /proxy = "http:\/\/proxy-user:proxy-password@127\.0\.0\.1:19081"/,
  );
  assert.match(invocation.config ?? "", /Bearer fake-key/);
  assert.equal(invocation.args.includes(proxy), false);
  assert.equal(invocation.args.includes("-x"), false);
});
