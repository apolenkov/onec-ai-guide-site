// Command line of check.ts: known keys, their combinations, and the npm trap of swallowed keys.
import { existsSync } from "node:fs";
import path from "node:path";
import process from "node:process";

import { EXAMPLE_DIR, fail } from "./core.ts";

export interface Options {
  readonly dir: string;
  readonly fix: boolean;
  readonly selfTest: boolean;
  readonly install: boolean;
}

const DIR = "--dir";
const FIX = "--fix";
const SELF_TEST = "--self-test";
const INSTALL = "--install";
const KEY_HINT = "Известные ключи: --dir <папка>, --fix, --self-test, --install.";
const FLAGS = new Set([FIX, SELF_TEST, INSTALL]);

/** npm takes `--key` before the `--` separator for itself and only sets an npm_config_* variable. */
const STRIPPED_BY_NPM: Readonly<Record<string, string>> = {
  npm_config_dir: DIR,
  npm_config_fix: FIX,
  npm_config_install: INSTALL,
  npm_config_self_test: SELF_TEST,
};

function failWhen(condition: boolean, message: string): void {
  if (condition) fail(message);
}

function refuseStrippedKeys(argv: readonly string[]): void {
  const lost = Object.entries(STRIPPED_BY_NPM).find(
    ([name, key]) => process.env[name] !== undefined && !argv.includes(key),
  );
  if (lost === undefined) return;
  const [, key] = lost;
  fail(
    `npm забрал ключ ${key} и не передал команде: без ключа проверка прошла бы молча. ` +
      `Передай ключ после разделителя: npm run check:order-phone -- ${key}`,
  );
}

interface Split {
  readonly flags: string[];
  readonly dirs: string[];
  readonly extra: string[];
}

function collect(argv: readonly string[]): Split {
  const flags: string[] = [];
  const dirs: string[] = [];
  const extra: string[] = [];
  for (let at = 0; at < argv.length; at += 1) {
    const arg = argv[at] ?? "";
    if (arg === DIR) {
      dirs.push(argv[at + 1] ?? "");
      at += 1;
    } else if (arg.startsWith("--")) {
      flags.push(arg);
    } else {
      extra.push(arg);
    }
  }
  return { flags, dirs, extra };
}

function refuseUnknown(flags: readonly string[]): void {
  const flag = flags.find((name) => !FLAGS.has(name));
  if (flag !== undefined) fail(`Неизвестный ключ ${flag}. ${KEY_HINT}`);
}

function refuseExtra(extra: readonly string[]): void {
  if (extra.length > 0) {
    fail(`Лишний аргумент: ${extra.join(", ")}. Позиционных аргументов нет. ${KEY_HINT}`);
  }
}

function refuseTwice(split: Split): void {
  const names = [...split.flags, ...split.dirs.map(() => DIR)];
  const twice = names.find((name, at) => at > 0 && names.indexOf(name) < at);
  if (twice !== undefined) fail(`Ключ ${twice} дан дважды.`);
}

function refuseIncompatible(split: Split): void {
  const { flags } = split;
  // `--dir` lives in split.dirs, so --install must be refused with it too: otherwise
  // check.ts would start the install and silently ignore the folder.
  failWhen(
    flags.includes(INSTALL) && (flags.length > 1 || split.dirs.length > 0),
    `${INSTALL} не сочетается с другими ключами: он только скачивает инструменты.`,
  );
  failWhen(
    flags.includes(FIX) && flags.includes(SELF_TEST),
    `${FIX} и ${SELF_TEST} не сочетаются: правь оригиналы или проверяй сами проверки.`,
  );
}

function resolveDir(dirs: readonly string[]): string {
  if (dirs.length === 0) return path.join(EXAMPLE_DIR, "config");
  const value = dirs[0] ?? "";
  failWhen(
    value === "" || value.startsWith("-"),
    `Нужна папка выгрузки, например: ${DIR} examples/order-phone/start`,
  );
  const resolved = path.resolve(value);
  failWhen(!existsSync(resolved), `Папка выгрузки не найдена: ${resolved}`);
  return resolved;
}

export function parseArgs(argv: readonly string[]): Options {
  refuseStrippedKeys(argv);
  const split = collect(argv);
  refuseTwice(split);
  refuseUnknown(split.flags);
  refuseExtra(split.extra);
  refuseIncompatible(split);
  return {
    dir: resolveDir(split.dirs),
    fix: split.flags.includes(FIX),
    selfTest: split.flags.includes(SELF_TEST),
    install: split.flags.includes(INSTALL),
  };
}
