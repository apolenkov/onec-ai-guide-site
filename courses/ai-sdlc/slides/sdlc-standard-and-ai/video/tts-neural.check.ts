import assert from "node:assert/strict";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import {
  backendEnvironment,
  combineSegments,
  qwenArguments,
  resolveModelCheckpoint,
  splitSentences,
  startQwenBackend,
  stopQwenBackend,
} from "./tts-neural.ts";
import { post } from "../../../../../tools/tts.ts";

const temporary = mkdtempSync(join(tmpdir(), "qwen-contract-test-"));

/** A report one synthetic program wrote; the fields are checked before the test reads them. */
type Report = {
  args: string[];
  ip?: string;
  offline?: string;
  transformersOffline?: string;
  config?: string;
  mode?: number;
};

const TEXT_FIELDS: ("ip" | "offline" | "transformersOffline" | "config")[] = [
  "ip",
  "offline",
  "transformersOffline",
  "config",
];

function readReport(path: string): Report {
  const value: unknown = JSON.parse(readFileSync(path, "utf8"));
  assert.ok(typeof value === "object" && value !== null, path);
  const field = (name: string): unknown => Reflect.get(value, name);
  const args = field("args");
  assert.ok(
    Array.isArray(args) && args.every((arg) => typeof arg === "string"),
    `${path}: args`,
  );
  const report: Report = { args };
  for (const name of TEXT_FIELDS) {
    const text = field(name);
    if (typeof text === "string") report[name] = text;
  }
  const mode = field("mode");
  if (typeof mode === "number") report.mode = mode;
  return report;
}
after(() => rmSync(temporary, { recursive: true, force: true }));

function syntheticCli(mode: "ready" | "error" | "timeout") {
  const file = join(temporary, `synthetic-${mode}.mjs`);
  const report = join(temporary, `${mode}.json`);
  const source = `#!/usr/bin/env node
import { createServer } from "node:http";
import { writeFileSync } from "node:fs";
const args = process.argv.slice(2);
const ip = args[args.indexOf("--ip") + 1];
const port = Number(args[args.indexOf("--port") + 1]);
writeFileSync(${JSON.stringify(report)}, JSON.stringify({ args, ip, port, offline: process.env.HF_HUB_OFFLINE, transformersOffline: process.env.TRANSFORMERS_OFFLINE }));
if (${JSON.stringify(mode)} === "error") { console.error("synthetic startup failure"); process.exit(23); }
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
  assert.equal(
    backendEnvironment({ TTS_ONLINE: "1", HF_HUB_OFFLINE: "0" }).HF_HUB_OFFLINE,
    "0",
  );
});

test("resolves cached model snapshots locally and only permits a remote ID when explicitly online", () => {
  const cache = join(temporary, "hf-cache");
  const snapshot = join(
    cache,
    "models--Synthetic--Tiny",
    "snapshots",
    "revision",
  );
  mkdirSync(snapshot, { recursive: true });
  writeFileSync(join(snapshot, "config.json"), "{}");
  writeFileSync(join(snapshot, "model.safetensors"), "synthetic fixture");
  assert.equal(
    resolveModelCheckpoint("Synthetic/Tiny", { HF_HUB_CACHE: cache }),
    snapshot,
  );
  assert.throws(
    () => resolveModelCheckpoint("Synthetic/Missing", { HF_HUB_CACHE: cache }),
    /not cached locally/,
  );
  assert.equal(
    resolveModelCheckpoint("Synthetic/Missing", { TTS_ONLINE: "1" }),
    "Synthetic/Missing",
  );
});

test("splits sentence boundaries and combines synthetic segments with 0.3 seconds silence", () => {
  assert.deepEqual(splitSentences("Первая фраза. Вторая фраза! Третья?"), [
    "Первая фраза.",
    "Вторая фраза!",
    "Третья?",
  ]);
  const first = join(temporary, "first.wav");
  const second = join(temporary, "second.wav");
  const combined = join(temporary, "combined.wav");
  for (const target of [first, second]) {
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
  combineSegments([first, second], combined, 24000);
  const probe = spawnSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      combined,
    ],
    { encoding: "utf8" },
  );
  assert.equal(probe.status, 0, probe.stderr);
  assert.ok(Math.abs(Number(probe.stdout.trim()) - 0.7) < 0.02, probe.stdout);
});

test("launches a synthetic subprocess with offline environment and terminates only it", async () => {
  const cli = syntheticCli("ready");
  const model = join(temporary, "synthetic-model");
  mkdirSync(model, { recursive: true });
  writeFileSync(join(model, "config.json"), "{}");
  writeFileSync(join(model, "model.safetensors"), "synthetic fixture");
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
    assert.equal(
      invocation.args[invocation.args.indexOf("--concurrency") + 1],
      "1",
    );
    assert.equal(new URL(backend.url).hostname, "127.0.0.1");
  } finally {
    const childPid = backend.process.pid;
    await stopQwenBackend(backend);
    assert.equal(
      backend.process.exitCode !== null || backend.process.signalCode !== null,
      true,
    );
    assert.ok(childPid);
  }
});

test("reports a CLI startup error and times out a non-listening child cleanly", async () => {
  const failingCli = syntheticCli("error");
  await assert.rejects(
    startQwenBackend({ cli: failingCli.file, startupTimeoutMs: 1500 }),
    /exited before its local server was ready.*synthetic startup failure/s,
  );

  const timeoutCli = syntheticCli("timeout");
  await assert.rejects(
    startQwenBackend({ cli: timeoutCli.file, startupTimeoutMs: 300 }),
    /Timed out after 300 ms/,
  );
  const invocation = readReport(timeoutCli.report);
  assert.equal(invocation.ip, "127.0.0.1");
});

test("dry-run counts lines without starting Qwen or reading the reference pair", () => {
  const spoken = join(temporary, "spoken.txt");
  writeFileSync(spoken, "Короткая синтетическая фраза.\n\nВторая строка.\n");
  const script = new URL("./tts-neural.ts", import.meta.url).pathname;
  const result = spawnSync(
    process.execPath,
    [
      script,
      join(temporary, "out"),
      spoken,
      "/not/opened.wav",
      "/not/opened.txt",
      "--dry-run",
    ],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /2 lines; local Qwen voice-clone backend/);
});

test("proxy credentials stay in the private curl config, not argv", () => {
  const report = join(temporary, "curl-invocation.json");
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
  const proxy = "http://proxy-user:proxy-password@127.0.0.1:19081";
  const originalPath = process.env.PATH;
  try {
    process.env.PATH = `${temporary}:${originalPath}`;
    assert.equal(
      post(
        "https://example.invalid/endpoint",
        { Authorization: "Bearer fake-key" },
        "{}",
        proxy,
      ).toString(),
      "ok",
    );
  } finally {
    process.env.PATH = originalPath;
  }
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
