// Headless Chrome launcher and a small Chrome DevTools Protocol client over the built-in WebSocket.
import { type ChildProcess, spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { asRecord, type Dict, isRecord } from "../../diagrams/shape.ts";

const DEFAULT_CHROME_PATHS = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];
const DEVTOOLS_PATTERN = /DevTools listening on (ws:\/\/\S+)/u;
const PROFILE_PREFIX = "check-site-chrome-";
const LAUNCH_TIMEOUT_MS = 15_000;
const STOP_TIMEOUT_MS = 3_000;
const STOP_KILL_WAIT_MS = 1_000;
const STOP_POLL_MS = 20;
const DEFAULT_EVENT_TIMEOUT_MS = 15_000;
const BLOCKED_URLS = [`http://*`, "https://*"];
const GUARD_SIGNALS = ["SIGINT", "SIGTERM", "SIGHUP"] as const;

export interface ChromeOptions {
  chrome?: string;
}

export interface ChromeSession {
  client: CdpClient;
  close(): Promise<void>;
}

export interface CdpEvent {
  method: string;
  params: Dict;
}

interface EventWaiter {
  promise: Promise<CdpEvent>;
  cancel(): void;
}

export interface CdpClient {
  send(method: string, params?: Dict): Promise<Dict>;
  onEvent(listener: (event: CdpEvent) => void): () => void;
  waitForEvent(method: string, timeoutMs?: number): EventWaiter;
  close(): void;
}

interface PendingCall {
  resolve(value: Dict): void;
  reject(error: Error): void;
}

interface ClientState {
  nextId: number;
  pending: Map<number, PendingCall>;
  listeners: Set<(event: CdpEvent) => void>;
}

function findChromePath(override: string | undefined, candidates: readonly string[]): string {
  const found = candidates.find((candidate) => existsSync(candidate));
  if (found === undefined) {
    throw new Error(`Google Chrome not found${override ? `: ${override}` : ""}; set CHROME`);
  }
  return found;
}

/** Locates Google Chrome (CHROME overrides the path). */
function findChrome(override: string | undefined = process.env.CHROME): string {
  const candidates = [override, ...DEFAULT_CHROME_PATHS].filter(
    (value): value is string => value !== undefined && value !== "",
  );
  return findChromePath(override, candidates);
}

function chromeArguments(profile: string): string[] {
  return [
    "--headless=new",
    "--use-mock-keychain",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    "--disable-background-networking",
    "--disable-component-update",
    "--disable-sync",
    "--metrics-recording-only",
    "--mute-audio",
    "--hide-scrollbars",
    "--remote-allow-origins=*",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    "about:blank",
  ];
}

function handleResponse(state: ClientState, message: Dict): void {
  if (typeof message.id !== "number") return;
  const call = state.pending.get(message.id);
  if (call === undefined) return;
  state.pending.delete(message.id);
  const error = asRecord(message.error ?? {}, "CDP error");
  if (typeof error.message === "string") {
    call.reject(new Error(`CDP: ${error.message}`));
    return;
  }
  call.resolve(asRecord(message.result ?? {}, "CDP result"));
}

function dispatchEventMessage(state: ClientState, message: Dict): void {
  if (typeof message.method !== "string") return;
  const event: CdpEvent = {
    method: message.method,
    params: asRecord(message.params ?? {}, "CDP event params"),
  };
  [...state.listeners].forEach((listener) => {
    listener(event);
  });
}

function parseForDispatch(state: ClientState, raw: unknown): void {
  let parsed: unknown;
  try {
    parsed = JSON.parse(typeof raw === "string" ? raw : String(raw));
  } catch {
    return;
  }
  if (!isRecord(parsed)) return;
  if (typeof parsed.id === "number") handleResponse(state, parsed);
  else if (typeof parsed.method === "string") dispatchEventMessage(state, parsed);
}

function createEventWaiter(state: ClientState, method: string, timeoutMs: number): EventWaiter {
  let cleanup = (): void => undefined;
  const promise = new Promise<CdpEvent>((resolve, reject) => {
    const listener = (event: CdpEvent): void => {
      if (event.method !== method) return;
      cleanup();
      resolve(event);
    };
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error(`CDP event timeout: ${method}`));
    }, timeoutMs);
    cleanup = (): void => {
      clearTimeout(timer);
      state.listeners.delete(listener);
    };
    state.listeners.add(listener);
  });
  return {
    promise,
    cancel: () => {
      cleanup();
    },
  };
}

/** Feeds messages into the client and rejects the waiting calls when the connection drops. */
function attachSocket(socket: WebSocket, state: ClientState): void {
  socket.addEventListener("message", (event) => {
    parseForDispatch(state, event.data);
  });
  socket.addEventListener("close", () => {
    state.pending.forEach((call) => {
      call.reject(new Error("CDP connection closed"));
    });
    state.pending.clear();
  });
}

function cdpClient(socket: WebSocket): CdpClient {
  const state: ClientState = { nextId: 1, pending: new Map(), listeners: new Set() };
  attachSocket(socket, state);
  const send = (method: string, params: Dict = {}): Promise<Dict> => {
    const id = state.nextId;
    state.nextId += 1;
    return new Promise((resolve, reject) => {
      state.pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  };
  const onEvent = (listener: (event: CdpEvent) => void): (() => void) => {
    state.listeners.add(listener);
    return () => {
      state.listeners.delete(listener);
    };
  };
  return {
    send,
    onEvent,
    waitForEvent: (method, timeoutMs = DEFAULT_EVENT_TIMEOUT_MS) =>
      createEventWaiter(state, method, timeoutMs),
    close: () => {
      socket.close();
    },
  };
}

function waitOpen(socket: WebSocket): Promise<void> {
  return new Promise((resolve, reject) => {
    socket.addEventListener("open", () => {
      resolve();
    });
    socket.addEventListener("error", () => {
      reject(new Error("CDP WebSocket connection failed"));
    });
  });
}

/** Connects to a CDP WebSocket endpoint. */
async function connectCdp(url: string): Promise<CdpClient> {
  const socket = new WebSocket(url);
  const client = cdpClient(socket);
  await waitOpen(socket);
  return client;
}

function startTimeout(): Error {
  return Object.assign(
    new Error(`Chrome start (DevTools) timed out after ${String(LAUNCH_TIMEOUT_MS)} ms`),
    { code: "ETIMEDOUT" },
  );
}

function isStartTimeout(error: unknown): boolean {
  return error instanceof Error && (error as NodeJS.ErrnoException).code === "ETIMEDOUT";
}

function waitDevTools(child: ChildProcess): Promise<string> {
  return new Promise((resolve, reject) => {
    let buffer = "";
    const timer = setTimeout(() => {
      finish(startTimeout());
    }, LAUNCH_TIMEOUT_MS);
    const finish = (error?: Error): void => {
      clearTimeout(timer);
      child.stderr?.removeListener("data", onData);
      if (error !== undefined) reject(error);
    };
    const onData = (chunk: Buffer | string): void => {
      buffer += String(chunk);
      const match = DEVTOOLS_PATTERN.exec(buffer);
      if (match?.[1] !== undefined) {
        finish();
        resolve(match[1]);
      }
    };
    child.stderr?.on("data", onData);
    child.once("error", (error) => {
      finish(error);
    });
    child.once("exit", (code) => {
      if (!DEVTOOLS_PATTERN.test(buffer))
        finish(new Error(`Chrome exited before DevTools: ${String(code)}`));
    });
  });
}

function listPages(host: string): Promise<unknown> {
  return fetch(`http://${host}/json/list`).then((response) => response.json() as Promise<unknown>);
}

function pageSocketOf(value: unknown): string | undefined {
  if (!Array.isArray(value)) return undefined;
  const page = value.filter(isRecord).find((item) => item.type === "page");
  return page !== undefined && typeof page.webSocketDebuggerUrl === "string"
    ? page.webSocketDebuggerUrl
    : undefined;
}

async function pageWebSocket(host: string): Promise<string> {
  const existing = pageSocketOf(await listPages(host));
  if (existing !== undefined) return existing;
  const response = await fetch(`http://${host}/json/new?about:blank`, { method: "PUT" });
  const created = pageSocketOf([await response.json()]);
  if (created === undefined) throw new Error("Chrome has no page target");
  return created;
}

async function enableDomains(client: CdpClient): Promise<void> {
  await client.send("Page.enable");
  await client.send("Runtime.enable");
  await client.send("Network.enable");
  await client.send("Log.enable");
  await client.send("Network.setBlockedURLs", { urls: BLOCKED_URLS });
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** Signals the own process group of a positive pid; ESRCH means the group is already gone. */
function killProcessGroup(pid: number | undefined, signal: NodeJS.Signals = "SIGKILL"): void {
  if (pid === undefined || pid <= 0) return;
  try {
    process.kill(-pid, signal);
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code !== "ESRCH") throw error;
  }
}

function groupAlive(pid: number): boolean {
  if (pid <= 0) return false;
  try {
    process.kill(-pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function waitGroupGone(pid: number, deadline: number): Promise<void> {
  while (groupAlive(pid) && Date.now() < deadline) await wait(STOP_POLL_MS);
}

async function waitChildExit(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) return;
  await new Promise<void>((resolve) => {
    child.once("exit", () => {
      resolve();
    });
  });
}

async function stopChild(child: ChildProcess): Promise<void> {
  const pid = child.pid;
  if (pid === undefined || pid <= 0) return;
  killProcessGroup(pid, "SIGTERM");
  await waitGroupGone(pid, Date.now() + STOP_TIMEOUT_MS);
  if (groupAlive(pid)) killProcessGroup(pid, "SIGKILL");
  await waitGroupGone(pid, Date.now() + STOP_KILL_WAIT_MS);
  await waitChildExit(child);
}

interface ChromeGuard {
  dispose(): void;
}

/** Removes this Chrome process group on exit or a fatal signal; signals are re-raised after cleanup. */
function guardChrome(child: ChildProcess, profile: string): ChromeGuard {
  let active = true;
  const cleanup = (): void => {
    if (!active) return;
    active = false;
    killProcessGroup(child.pid);
    rmSync(profile, { recursive: true, force: true });
  };
  const onExit = (): void => {
    cleanup();
  };
  const signalHandlers: { signal: NodeJS.Signals; handler: () => void }[] = [];
  const dispose = (): void => {
    active = false;
    process.removeListener("exit", onExit);
    for (const { signal, handler } of signalHandlers) process.removeListener(signal, handler);
  };
  for (const signal of GUARD_SIGNALS) {
    const handler = (): void => {
      cleanup();
      dispose();
      process.kill(process.pid, signal);
    };
    signalHandlers.push({ signal, handler });
    process.on(signal, handler);
  }
  process.on("exit", onExit);
  return { dispose };
}

interface OwnedChrome {
  child: ChildProcess;
  profile: string;
  guard: ChromeGuard;
}

async function closeSession(client: CdpClient, owned: OwnedChrome): Promise<void> {
  client.close();
  try {
    await stopChild(owned.child);
  } finally {
    rmSync(owned.profile, { recursive: true, force: true });
    owned.guard.dispose();
  }
}

async function launchOnce(chrome: string, profile: string): Promise<ChromeSession> {
  const child = spawn(chrome, chromeArguments(profile), {
    stdio: ["ignore", "ignore", "pipe"],
    detached: process.platform !== "win32",
  });
  const owned: OwnedChrome = { child, profile, guard: guardChrome(child, profile) };
  try {
    const browserUrl = new URL(await waitDevTools(child));
    const socketUrl = await pageWebSocket(browserUrl.host);
    const client = await connectCdp(socketUrl);
    await enableDomains(client);
    return {
      client,
      close: () => closeSession(client, owned),
    };
  } catch (error: unknown) {
    owned.guard.dispose();
    killProcessGroup(child.pid);
    rmSync(profile, { recursive: true, force: true });
    throw error;
  }
}

function retryAllowed(error: unknown, attempt: number): boolean {
  return attempt < 1 && isStartTimeout(error);
}

async function launchWithRetry(chrome: string, attempt: number): Promise<ChromeSession> {
  const profile = mkdtempSync(join(tmpdir(), PROFILE_PREFIX));
  try {
    return await launchOnce(chrome, profile);
  } catch (error: unknown) {
    if (!retryAllowed(error, attempt)) throw error;
    console.error(`${String(error)}; retry ${String(attempt + 1)} of 1`);
    return await launchWithRetry(chrome, attempt + 1);
  }
}

/** Starts headless Chrome and connects to its first page target; a start timeout gets one logged retry. */
export async function launchChrome(options: ChromeOptions = {}): Promise<ChromeSession> {
  return await launchWithRetry(findChrome(options.chrome), 0);
}
