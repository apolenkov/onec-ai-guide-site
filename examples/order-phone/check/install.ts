// Installation: pinned releases are downloaded, checked by sha256 and unpacked into .cache.
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

import {
  type Asset,
  BSLLS_BASE,
  CACHE_DIR,
  DIGESTS,
  EXEC_MODE,
  fail,
  firstLine,
  FORMAT_VERSION,
  jarFile,
  LINT_VERSION,
  ONESCRIPT_BASE,
  ONESCRIPT_VERSION,
  oscriptBinary,
  requireJava,
  resolveTools,
  run,
} from "./core.ts";

/** For unzip this exit code means warnings only, e.g. a file name in another encoding. */
const UNZIP_WARNINGS_ONLY = 1;

function sha256Of(file: string): string {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

function digestFor(file: string): string {
  const digest = DIGESTS[file];
  if (digest === undefined) return fail(`Для ${file} нет закрепленного значения sha256.`);
  return digest;
}

async function downloadVerified(asset: Asset, destDir: string): Promise<string> {
  const response = await fetch(asset.url);
  if (!response.ok) {
    return fail(`Не удалось скачать ${asset.url}: HTTP ${response.status} ${response.statusText}`);
  }
  const dest = path.join(destDir, asset.file);
  writeFileSync(dest, Buffer.from(await response.arrayBuffer()));
  if (sha256Of(dest) !== digestFor(asset.file)) {
    rmSync(dest, { force: true });
    return fail(`sha256 файла ${asset.file} не совпал с закрепленным: скачанное удалено.`);
  }
  return dest;
}

function platformKey(): string {
  const names: Readonly<Record<string, string>> = { darwin: "osx", linux: "linux", win32: "win" };
  const osName = names[process.platform] ?? process.platform;
  return `${osName}-${process.arch}`;
}

function makeExecutable(file: string): void {
  if (process.platform !== "win32" && existsSync(file)) chmodSync(file, EXEC_MODE);
}

/** Why the unpacker failed, or null when the run is acceptable. Silence must never look like success. */
function unpackFailure(
  tarReadsZip: boolean,
  command: string,
  result: SpawnSyncReturns<string>,
): string | null {
  if (result.error !== undefined)
    return `нет команды ${command}: ${firstLine(result.error.message)}`;
  if (result.signal !== null) return `распаковка прервана сигналом ${result.signal}`;
  const warningsOnly = !tarReadsZip && result.status === UNZIP_WARNINGS_ONLY;
  if (result.status !== 0 && !warningsOnly) return firstLine(result.stderr);
  return null;
}

function unpack(archive: string, target: string): void {
  // tar of macOS and Windows reads zip and keeps Cyrillic names; macOS unzip cannot write them.
  const tarReadsZip = process.platform !== "linux";
  const command = tarReadsZip ? "tar" : "unzip";
  const args = tarReadsZip ? ["-xf", archive, "-C", target] : ["-q", archive, "-d", target];
  const reason = unpackFailure(
    tarReadsZip,
    command,
    spawnSync(command, args, { encoding: "utf8" }),
  );
  if (reason !== null) fail(`Не удалось распаковать ${path.basename(archive)}: ${reason}`);
  const oscript = oscriptBinary(target);
  if (!existsSync(oscript)) {
    fail(
      `После распаковки ${path.basename(archive)} нет ${path.join("bin", path.basename(oscript))}.`,
    );
  }
  makeExecutable(oscript);
  signForAppleSilicon(oscript);
}

/** Apple Silicon kills unsigned binaries, so the release gets an ad-hoc signature. */
function signForAppleSilicon(binary: string): void {
  if (process.platform !== "darwin" || process.arch !== "arm64") return;
  // run() turns a failed spawn (ENOENT, EACCES) into a string stderr, unlike a raw
  // spawnSync where result.stderr is null and firstLine would crash with a TypeError.
  const result = run("codesign", ["--sign", "-", "--force", binary]);
  if (result.status !== 0) fail(`Не удалось подписать oscript: ${firstLine(result.stderr)}`);
}

async function unpackOneScript(): Promise<void> {
  const file = `OneScript-${ONESCRIPT_VERSION}-${platformKey()}.zip`;
  digestFor(file);
  const archive = await downloadVerified({ file, url: `${ONESCRIPT_BASE}/${file}` }, CACHE_DIR);
  const target = path.join(CACHE_DIR, "onescript");
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  unpack(archive, target);
  rmSync(archive, { force: true });
}

export async function install(): Promise<boolean> {
  console.log(`Установка: скачиваю закреплённые версии в ${CACHE_DIR} (папка в .gitignore).`);
  requireJava(resolveTools().java);
  mkdirSync(CACHE_DIR, { recursive: true });
  for (const version of [LINT_VERSION, FORMAT_VERSION]) {
    const file = jarFile(version);
    await downloadVerified({ file, url: `${BSLLS_BASE}/v${version}/${file}` }, CACHE_DIR);
  }
  await unpackOneScript();
  console.log(
    "Установка: готово. Переменные JAVA, OSCRIPT, BSLLS_JAR и BSLLS_FORMAT_JAR перекрывают эти пути.",
  );
  return true;
}
