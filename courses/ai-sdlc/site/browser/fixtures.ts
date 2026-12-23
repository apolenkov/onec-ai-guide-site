// Runs a browser script of this folder with fake globals.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Mock } from "node:test";
import vm from "node:vm";

import { toBrowserJs } from "../../../../tools/lib/browser.ts";

export type Handler = (event: unknown) => void;

/** Runs the browser script `name` from this folder in a fresh vm context. */
export function runBrowser(name: string, context: Record<string, unknown>): void {
  const source = readFileSync(join(import.meta.dirname, name), "utf8");
  vm.runInNewContext(toBrowserJs(source), context);
}

interface SetAttributes {
  setAttribute: Mock<(name: string, value: string) => void>;
}

export function lastAttribute(node: SetAttributes, name: string): string | undefined {
  const call = node.setAttribute.mock.calls.findLast((item) => item.arguments[0] === name);
  return call?.arguments[1];
}
