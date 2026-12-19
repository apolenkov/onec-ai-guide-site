// A page driver over CDP: navigation, history, evaluation, screenshots and browser diagnostics.
import { writeFileSync } from "node:fs";

import { asRecord, type Dict, isRecord, listAt, stringAt } from "../../diagrams/shape.ts";
import type { CdpClient, CdpEvent } from "./cdp.ts";

const NAVIGATION_TIMEOUT_MS = 15_000;
const HISTORY_TIMEOUT_MS = 5_000;
const NETWORK_ABORTED = "net::ERR_ABORTED";
const LOAD_EVENT = "Page.loadEventFired";
const HTTP_ERROR_STATUS = 400;
const SCREENSHOT_SCALE = 1;
const DEFAULT_VIEWPORT_WIDTH = 1440;
const DEFAULT_VIEWPORT_HEIGHT = 900;

interface DiagnosticState {
  errors: Set<string>;
  requests: Map<string, string>;
}

export interface PageDriver {
  client: CdpClient;
  navigate(url: string): Promise<void>;
  clickLink(linkIndex: number): Promise<void>;
  goBack(): Promise<void>;
  goForward(): Promise<void>;
  evaluate(expression: string): Promise<unknown>;
  currentUrl(): Promise<string>;
  screenshot(path: string): Promise<void>;
  setViewport(width: number, height: number): Promise<void>;
  takeErrors(): string[];
  clearEvents(): void;
}

function remoteText(value: unknown): string {
  if (!isRecord(value)) return String(value);
  if (typeof value.value === "string") return value.value;
  if (typeof value.value === "number" || typeof value.value === "boolean")
    return String(value.value);
  if (typeof value.description === "string") return value.description;
  return typeof value.type === "string" ? value.type : "?";
}

function exceptionText(details: Dict): string {
  const exception = isRecord(details.exception) ? details.exception : {};
  if (typeof exception.description === "string") return exception.description;
  return typeof details.text === "string" ? details.text : "exception";
}

function onException(params: Dict, state: DiagnosticState): void {
  const details = asRecord(params.exceptionDetails, "exceptionDetails");
  state.errors.add(`console error: ${exceptionText(details)}`);
}

function onConsole(params: Dict, state: DiagnosticState): void {
  const type = params.type;
  if (type !== "error" && type !== "assert") return;
  const args = listAt(params, "args", "console event").map(remoteText);
  state.errors.add(`console error: ${args.join(" ")}`);
}

function onLog(params: Dict, state: DiagnosticState): void {
  const entry = asRecord(params.entry, "log entry");
  if (entry.level !== "error") return;
  const text = typeof entry.text === "string" ? entry.text : "log error";
  const url = typeof entry.url === "string" ? ` (${entry.url})` : "";
  state.errors.add(`log error: ${text}${url}`);
}

function onRequest(params: Dict, state: DiagnosticState): void {
  const request = asRecord(params.request, "request");
  const id = stringAt(params, "requestId", "requestWillBeSent");
  const url = stringAt(request, "url", "request");
  state.requests.set(id, url);
}

function onLoadingFailed(params: Dict, state: DiagnosticState): void {
  const errorText = typeof params.errorText === "string" ? params.errorText : "failed";
  if (params.canceled === true || errorText === NETWORK_ABORTED) return;
  const id = typeof params.requestId === "string" ? params.requestId : "";
  const url = state.requests.get(id) ?? id;
  if (params.blockedReason === "inspector") state.errors.add(`external resource blocked: ${url}`);
  else state.errors.add(`resource failed: ${url}: ${errorText}`);
}

function onResponse(params: Dict, state: DiagnosticState): void {
  const response = asRecord(params.response, "response");
  const status = typeof response.status === "number" ? response.status : 0;
  if (status < HTTP_ERROR_STATUS) return;
  const url = typeof response.url === "string" ? response.url : "";
  state.errors.add(`resource status ${String(status)}: ${url}`);
}

type EventHandler = (params: Dict, state: DiagnosticState) => void;
const EVENT_HANDLERS: Readonly<Record<string, EventHandler>> = {
  "Runtime.exceptionThrown": onException,
  "Runtime.consoleAPICalled": onConsole,
  "Log.entryAdded": onLog,
  "Network.requestWillBeSent": onRequest,
  "Network.loadingFailed": onLoadingFailed,
  "Network.responseReceived": onResponse,
};

function attachDiagnostics(client: CdpClient): DiagnosticState {
  const state: DiagnosticState = { errors: new Set(), requests: new Map() };
  client.onEvent((event: CdpEvent) => {
    EVENT_HANDLERS[event.method]?.(event.params, state);
  });
  return state;
}

function describeEvaluateFailure(details: Dict): string {
  if (isRecord(details.exception)) {
    const description = details.exception.description;
    if (typeof description === "string") return description;
  }
  return typeof details.text === "string" ? details.text : "evaluation failed";
}

async function evaluateRaw(client: CdpClient, expression: string): Promise<unknown> {
  const response = await client.send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (response.exceptionDetails !== undefined) {
    throw new Error(
      describeEvaluateFailure(asRecord(response.exceptionDetails, "exceptionDetails")),
    );
  }
  const result = asRecord(response.result ?? {}, "Runtime.evaluate result");
  if (result.subtype === "error") {
    const description = result.description;
    throw new Error(typeof description === "string" ? description : "evaluation error value");
  }
  return result.value;
}

const SETTLE_EXPRESSION = `(async () => {
  if (document.fonts && document.fonts.ready) {
    try { await document.fonts.ready; } catch {}
  }
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  return document.readyState;
})()`;

async function settlePage(client: CdpClient): Promise<void> {
  await evaluateRaw(client, SETTLE_EXPRESSION);
}

async function navigateTo(client: CdpClient, url: string): Promise<void> {
  const waiter = client.waitForEvent(LOAD_EVENT, NAVIGATION_TIMEOUT_MS);
  const result = await client.send("Page.navigate", { url });
  const errorText = typeof result.errorText === "string" ? result.errorText : "";
  if (errorText !== "") {
    waiter.cancel();
    throw new Error(`navigation failed: ${url}: ${errorText}`);
  }
  await waiter.promise;
  await settlePage(client);
}

async function clickLinkIndex(client: CdpClient, linkIndex: number): Promise<void> {
  const waiter = client.waitForEvent(LOAD_EVENT, NAVIGATION_TIMEOUT_MS);
  const expression = `(() => {
    const element = document.querySelectorAll("a[href], area[href]")[${String(linkIndex)}];
    if (!(element instanceof HTMLElement)) return false;
    element.click();
    return true;
  })()`;
  const clicked = await evaluateRaw(client, expression);
  if (clicked !== true) {
    waiter.cancel();
    throw new Error(`link ${String(linkIndex)} was not clickable`);
  }
  await waiter.promise;
  await settlePage(client);
}

async function historyStep(client: CdpClient, direction: "back" | "forward"): Promise<void> {
  const waiter = client.waitForEvent(LOAD_EVENT, HISTORY_TIMEOUT_MS);
  await evaluateRaw(client, `history.${direction}()`);
  await waiter.promise;
  await settlePage(client);
}

async function captureScreenshot(client: CdpClient, path: string): Promise<void> {
  const response = await client.send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: false,
  });
  const data = typeof response.data === "string" ? response.data : "";
  if (data === "") throw new Error("empty screenshot");
  writeFileSync(path, Buffer.from(data, "base64"));
}

function createDriver(client: CdpClient): PageDriver {
  const diagnostics = attachDiagnostics(client);
  return {
    client,
    navigate: (url) => navigateTo(client, url),
    clickLink: (index) => clickLinkIndex(client, index),
    goBack: () => historyStep(client, "back"),
    goForward: () => historyStep(client, "forward"),
    evaluate: (expression) => evaluateRaw(client, expression),
    currentUrl: async () => {
      const value = await evaluateRaw(client, "location.href");
      return typeof value === "string" ? value : "";
    },
    screenshot: (path) => captureScreenshot(client, path),
    setViewport: async (width, height) => {
      await client.send("Emulation.setDeviceMetricsOverride", {
        width,
        height,
        deviceScaleFactor: SCREENSHOT_SCALE,
        mobile: false,
      });
    },
    takeErrors: () => [...diagnostics.errors],
    clearEvents: () => {
      diagnostics.errors.clear();
      diagnostics.requests.clear();
    },
  };
}

/** Creates a driver on the first Chrome page target and sets the default viewport. */
export async function openPageDriver(client: CdpClient): Promise<PageDriver> {
  const driver = createDriver(client);
  await driver.setViewport(DEFAULT_VIEWPORT_WIDTH, DEFAULT_VIEWPORT_HEIGHT);
  return driver;
}
