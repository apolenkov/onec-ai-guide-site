// Tests of the Chrome launch guard: SIGINT and a crash during the DevTools wait stop Chrome's own group.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { setTimeout as delay } from "node:timers/promises";

const CDP_URL = new URL("./cdp.ts", import.meta.url).href;
const CHROME_STUB = `#!/bin/sh
sleep 60 &
worker=$!
printf '%d %d\\n' "$$" "$worker" > "$TRACE.part"
mv "$TRACE.part" "$TRACE"
wait "$worker"
`;

function workerSource(): string {
  return `import { existsSync } from "node:fs";
import { launchChrome } from ${JSON.stringify(CDP_URL)};
const chrome = process.env.FAKE_CHROME;
if (!chrome) throw new Error("FAKE_CHROME missing");
if (process.env.MODE === "crash") {
  setInterval(() => {
    if (existsSync(process.env.TRACE)) throw new Error("synthetic crash");
  }, 20);
}
try {
  await launchChrome({ chrome });
} catch (error) {
  console.error(error);
  process.exit(99);
}
`;
}

interface WorkerCase {
  base: string;
  proc: ReturnType<typeof spawn>;
  trace: string;
  done: Promise<{ code: number | null; signal: NodeJS.Signals | null }>;
  stderr: () => string;
}

interface FixturePaths {
  chrome: string;
  worker: string;
  trace: string;
}

function readProcesses(trace: string): number[] {
  return readFileSync(trace, "utf8").trim().split(/\s+/).map(Number);
}

function traceProcesses(trace: string): number[] | undefined {
  if (!existsSync(trace)) return undefined;
  const parts = readFileSync(trace, "utf8").trim().split(/\s+/);
  if (parts.length < 2 || !parts.every((part) => /^\d+$/u.test(part))) return undefined;
  return parts.map(Number);
}

async function waitTrace(trace: string): Promise<void> {
  const deadline = Date.now() + 5_000;
  while (traceProcesses(trace) === undefined && Date.now() < deadline) await delay(20);
  assert.ok(traceProcesses(trace) !== undefined, "fake Chrome did not report both pids");
}

function sentinel(t: TestContext): number {
  const proc = spawn("sleep", ["18"], { stdio: "ignore" });
  t.after(() => {
    proc.kill();
  });
  return proc.pid ?? 0;
}

function processAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException).code === "ESRCH") return false;
    throw cause;
  }
  return true;
}

async function assertGroupStopped(trace: string, sentinelPid: number): Promise<void> {
  const ids = readProcesses(trace);
  assert.ok(ids.length >= 2);
  const deadline = Date.now() + 5_000;
  while (ids.some(processAlive) && Date.now() < deadline) await delay(20);
  for (const pid of ids) {
    assert.throws(
      () => {
        process.kill(pid, 0);
      },
      /ESRCH/u,
      `process ${String(pid)} is alive`,
    );
  }
  assert.doesNotThrow(() => {
    process.kill(sentinelPid, 0);
  });
}

function writeFixture(base: string): FixturePaths {
  const home = join(base, "home");
  const temp = join(base, "tmp");
  mkdirSync(home);
  mkdirSync(temp);
  const chrome = join(base, "chrome.sh");
  const worker = join(base, "worker.mjs");
  const trace = join(base, "chrome.pids");
  writeFileSync(chrome, CHROME_STUB, { mode: 0o755 });
  writeFileSync(worker, workerSource());
  return { chrome, worker, trace };
}

function workerEnv(base: string, paths: FixturePaths, mode: string): NodeJS.ProcessEnv {
  return {
    ...process.env,
    HOME: join(base, "home"),
    TMPDIR: join(base, "tmp"),
    FAKE_CHROME: paths.chrome,
    TRACE: paths.trace,
    MODE: mode,
  };
}

function killPid(pid: number | undefined): void {
  if (pid === undefined || pid <= 0) return;
  try {
    process.kill(pid, "SIGKILL");
  } catch {
    // Already gone.
  }
}

function killGroup(pid: number | undefined): void {
  if (pid === undefined || pid <= 0) return;
  try {
    process.kill(-pid, "SIGKILL");
  } catch {
    // Already gone.
  }
}

function cleanupCase(base: string, trace: string, proc: ReturnType<typeof spawn>): void {
  killGroup(proc.pid);
  if (existsSync(trace)) readProcesses(trace).forEach(killPid);
  rmSync(base, { recursive: true, force: true });
}

function workerCase(t: TestContext, mode: "ctrl-c" | "crash"): WorkerCase {
  const base = mkdtempSync(join(tmpdir(), "cdp-guard-"));
  const paths = writeFixture(base);
  const proc = spawn(process.execPath, [paths.worker], {
    env: workerEnv(base, paths, mode),
    detached: true,
    stdio: ["ignore", "ignore", "pipe"],
  });
  const chunks: string[] = [];
  proc.stderr.on("data", (chunk: Buffer | string) => {
    chunks.push(String(chunk));
  });
  const done = new Promise<{ code: number | null; signal: NodeJS.Signals | null }>((resolve) => {
    proc.once("exit", (code, signal) => {
      resolve({ code, signal });
    });
  });
  t.after(() => {
    cleanupCase(base, paths.trace, proc);
  });
  return { base, proc, trace: paths.trace, done, stderr: () => chunks.join("") };
}

test(
  "SIGINT during the DevTools wait kills Chrome's group and is re-raised",
  { timeout: 15_000 },
  async (t) => {
    const f = workerCase(t, "ctrl-c");
    const sentinelPid = sentinel(t);
    await waitTrace(f.trace);
    if (f.proc.pid === undefined) throw new Error("worker pid is missing");
    process.kill(-f.proc.pid, "SIGINT");
    const result = await f.done;
    assert.equal(result.signal, "SIGINT");
    await assertGroupStopped(f.trace, sentinelPid);
  },
);

test(
  "a crash during the DevTools wait kills Chrome's group and keeps the error",
  { timeout: 15_000 },
  async (t) => {
    const f = workerCase(t, "crash");
    const sentinelPid = sentinel(t);
    await waitTrace(f.trace);
    const result = await f.done;
    assert.notEqual(result.code, 0);
    assert.match(f.stderr(), /synthetic crash/u);
    await assertGroupStopped(f.trace, sentinelPid);
  },
);
