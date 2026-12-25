#!/usr/bin/env node
// One command checks the order-phone example: BSL format, BSL lint and the OneScript test.
// The modules of the command live in check/, and check/core.ts pins the versions of the tools.
// Only the Node.js standard library; output is in Russian. Overrides: JAVA, OSCRIPT, BSLLS_JAR, BSLLS_FORMAT_JAR.
// Usage: node examples/order-phone/check.ts [--dir <dump>] [--fix] [--self-test] [--install]
import process from "node:process";

import { parseArgs } from "./check/args.ts";
import { isCheckFailure, removeTemps, resolveTools, type Tools } from "./check/core.ts";
import { checkFormat } from "./check/format.ts";
import { install } from "./check/install.ts";
import { checkLint } from "./check/lint.ts";
import { checkOscriptTest } from "./check/run-test.ts";
import { runSelfTest } from "./check/selftest.ts";

function runChecks(sourceDir: string, tools: Tools, fix: boolean): boolean {
  if (!checkFormat(sourceDir, tools, fix)) return false;
  const lint = checkLint(sourceDir, tools);
  const testOk = checkOscriptTest(sourceDir, tools);
  return lint.ok && testOk;
}

async function main(): Promise<boolean> {
  const options = parseArgs(process.argv.slice(2));
  if (options.install) return install();
  const tools = resolveTools();
  return options.selfTest
    ? runSelfTest(options.dir, tools)
    : runChecks(options.dir, tools, options.fix);
}

try {
  process.exitCode = (await main()) ? 0 : 1;
} catch (error: unknown) {
  removeTemps();
  if (!isCheckFailure(error)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
