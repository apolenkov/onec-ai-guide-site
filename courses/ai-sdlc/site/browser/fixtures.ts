// Shared fake browser globals and script runners for the site browser tests.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Mock } from "node:test";
import vm from "node:vm";

import { toBrowserJs } from "../../../../tools/lib/browser.ts";

export type Handler = (event: unknown) => void;
export type Listen = Mock<(type: string, handler: Handler) => void>;

interface RoleStub {
  name: string;
  [Symbol.hasInstance]: (value: unknown) => boolean;
}

function roleStub(name: string, role?: string): RoleStub {
  return {
    name,
    [Symbol.hasInstance]: (value: unknown): boolean => {
      if (typeof value !== "object" || value === null) return false;
      const actual: unknown = Reflect.get(value, "fakeRole");
      return typeof actual === "string" && (role === undefined || actual === role);
    },
  };
}

export const ElementStub = roleStub("Element");
export const HTMLElementStub = roleStub("HTMLElement");
export const HTMLDetailsElementStub = roleStub("HTMLDetailsElement", "details");
export const HTMLButtonElementStub = roleStub("HTMLButtonElement", "button");
export const HTMLInputElementStub = roleStub("HTMLInputElement", "input");

/** Runs the browser script `name` from this folder in a fresh vm context. */
export function runBrowser(name: string, context: Record<string, unknown>): void {
  const source = readFileSync(join(import.meta.dirname, name), "utf8");
  vm.runInNewContext(toBrowserJs(source), context);
}

interface SetAttributes {
  setAttribute: Mock<(name: string, value: string) => void>;
}

interface ToggleAttributes {
  toggleAttribute: Mock<(name: string, force: boolean) => void>;
}

export function lastAttribute(node: SetAttributes, name: string): string | undefined {
  const call = node.setAttribute.mock.calls.findLast((item) => item.arguments[0] === name);
  return call?.arguments[1];
}

export function lastToggle(node: ToggleAttributes, name: string): boolean | undefined {
  const call = node.toggleAttribute.mock.calls.findLast((item) => item.arguments[0] === name);
  return call?.arguments[1];
}

export function eventPlayer(listen: Listen): (type: string, payload?: object) => void {
  return (type: string, payload: object = {}): void => {
    listen.mock.calls
      .filter((call) => call.arguments[0] === type)
      .forEach((call) => {
        call.arguments[1](payload);
      });
  };
}
