// Shared constants, types and helpers of the order-phone checks.
// Versions and sha256 of the tools are pinned here; --install verifies downloads against them.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";

export const EXAMPLE_DIR = path.resolve(import.meta.dirname, "..");
const REPO_ROOT = path.resolve(EXAMPLE_DIR, "..", "..");
export const CACHE_DIR = path.join(REPO_ROOT, ".cache", "order-phone");
export const LINT_VERSION = "1.0.7";
// Stable 1.0.7 `format` crashes (bsl-language-server issue 4575), rc.12 needs Java 25, so we stay on rc.11.
export const FORMAT_VERSION = "1.1.0-rc.11";
export const ONESCRIPT_VERSION = "2.2.0";
export const BSLLS_BASE = "https://github.com/1c-syntax/bsl-language-server/releases/download";
export const ONESCRIPT_BASE = `https://github.com/EvilBeaver/OneScript/releases/download/v${ONESCRIPT_VERSION}`;
export const COMMON_MODULE = path.join(
  "CommonModules",
  "ЗаказыПокупателейКлиентСервер",
  "Ext",
  "Module.bsl",
);
export const FORM_MODULE = path.join(
  "Documents",
  "ЗаказПокупателя",
  "Forms",
  "ФормаДокумента",
  "Ext",
  "Form",
  "Module.bsl",
);
export const INSTALL_HINT = "сначала выполните: npm run check:order-phone -- --install";
export const EXEC_MODE = 0o755;
const JAVA_MAJOR = 21;

/** Release files and their pinned SHA-256; --install verifies downloads. */
export const DIGESTS: Readonly<Record<string, string>> = {
  [`bsl-language-server-${LINT_VERSION}-exec.jar`]:
    "9f62765edd344d66456da24c906eaf623a03c56e90e5aafee466200100909f64",
  [`bsl-language-server-${FORMAT_VERSION}-exec.jar`]:
    "fb5e02dc158f2312e01642184cebad7fb7c85215a96604058ad464fa94920280",
  [`OneScript-${ONESCRIPT_VERSION}-linux-x64.zip`]:
    "3b3b0a96e141d6758b74cbf492d5e5c11823bfd92318caff1aaa19bd500f1df7",
  [`OneScript-${ONESCRIPT_VERSION}-osx-arm64.zip`]:
    "c1869194b2fd1935b9ca190dc0604426f6b1f4a43729b287b38133a16dc3b744",
  [`OneScript-${ONESCRIPT_VERSION}-osx-x64.zip`]:
    "2d1b0dc8b3693cbb531d8d60ef2f60a90b8c0785d569360f132b5dcc256e5b4f",
  [`OneScript-${ONESCRIPT_VERSION}-win-x64.zip`]:
    "b12f2c44445e19d5c627f63af5cefd3eb7ad4e36b939bbd49c073e0956928267",
};

export interface Asset {
  readonly file: string;
  readonly url: string;
}

export interface Tools {
  readonly java: string;
  readonly oscript: string;
  readonly lintJar: string;
  readonly formatJar: string;
}

export interface Run {
  readonly status: number;
  readonly stdout: string;
  readonly stderr: string;
}

/** Marks the expected failures whose text the entry prints as is, without a stack trace. */
const EXPECTED = Symbol("expected check failure");

/** Stops the run with a readable Russian message; the entry prints it after the cleanup. */
export function fail(message: string): never {
  throw Object.assign(new Error(message), { [EXPECTED]: true } as const);
}

/** Is it a failure made by `fail`, as opposed to a bug that must show its stack? */
export function isCheckFailure(error: unknown): error is Error {
  return error instanceof Error && Object.hasOwn(error, EXPECTED);
}

const tempFolders: string[] = [];

/** A temporary folder that `removeTemps` deletes even when a check fails halfway. */
export function tempFolder(prefix: string): string {
  const folder = mkdtempSync(path.join(os.tmpdir(), prefix));
  tempFolders.push(folder);
  return folder;
}

/** Deletes the temporary folders created by this run; deleting an absent folder is fine. */
export function removeTemps(): void {
  for (const folder of tempFolders.splice(0)) {
    rmSync(folder, { recursive: true, force: true });
  }
}

export function firstLine(text: string): string {
  return text.split(/\r?\n/u)[0] ?? "";
}

export function printAll(lines: readonly string[]): void {
  for (const line of lines) console.error(line);
}

function envOr(name: string, fallback: string): string {
  const value = process.env[name];
  return value === undefined || value === "" ? fallback : value;
}

export function requireFile(file: string, hint: string): string {
  if (!existsSync(file)) fail(`Нет файла ${file}: ${hint}`);
  return file;
}

export function run(command: string, args: readonly string[]): Run {
  const result = spawnSync(command, args, { encoding: "utf8" });
  if (result.error !== undefined) {
    return { status: 1, stdout: "", stderr: result.error.message };
  }
  return { status: result.status ?? 1, stdout: result.stdout, stderr: result.stderr };
}

export function jarFile(version: string): string {
  return `bsl-language-server-${version}-exec.jar`;
}

/** The oscript binary inside an unpacked OneScript release. */
export function oscriptBinary(root: string): string {
  return path.join(root, "bin", process.platform === "win32" ? "oscript.exe" : "oscript");
}

export function resolveTools(): Tools {
  return {
    java: envOr("JAVA", "java"),
    oscript: envOr("OSCRIPT", oscriptBinary(path.join(CACHE_DIR, "onescript"))),
    lintJar: envOr("BSLLS_JAR", path.join(CACHE_DIR, jarFile(LINT_VERSION))),
    formatJar: envOr("BSLLS_FORMAT_JAR", path.join(CACHE_DIR, jarFile(FORMAT_VERSION))),
  };
}

export function listBsl(root: string): string[] {
  const entries = readdirSync(root, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".bsl"))
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort();
}

/** Comparison form of a BSL file: no BOM, CR or final newline. */
export function normalizeBsl(text: string): string {
  return text
    .replace(/^\uFEFF/u, "")
    .replaceAll("\r", "")
    .replace(/\n$/u, "");
}

export function copyTree(source: string, prefix: string): string {
  const copy = tempFolder(prefix);
  cpSync(source, copy, { recursive: true });
  return copy;
}

/** Fails unless java -version runs and reports at least JAVA_MAJOR. */
export function requireJava(java: string): void {
  const result = run(java, ["-version"]);
  const first = firstLine(result.stderr || result.stdout);
  const found = `${result.stderr}${result.stdout}`;
  const major = Number.parseInt(/version "(\d+)/u.exec(found)?.[1] ?? "0", 10);
  if (result.status !== 0 || major < JAVA_MAJOR) {
    fail(
      `Нужна Java 21 — её нет или она старая (${first}). Установите Java 21 сами и повторите команду.`,
    );
  }
}
