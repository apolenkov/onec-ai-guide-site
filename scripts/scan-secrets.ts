// Даже после маскировки совпадения рядом могут остаться открытые данные для входа.
import { spawnSync, type SpawnSyncReturns } from "node:child_process";

const NOT_INSTALLED = 127;
const REPORT_LIMIT = 67_108_864; // 64 MiB

const [, , source = "индекс", ...args] = process.argv;
function checkNames(): number {
  if (args[0] !== "git") return 0;
  const [, range = "--all"] = args.join(" ").split(/--log-opts[= ]/u, 2);
  const command = args.includes("--staged")
    ? ["diff", "--staged"]
    : ["log", "--format=", "--root", "-m", ...range.split(" ")];
  const names = spawnSync(
    "git",
    [...command, "--diff-filter=d", "--name-only", "--no-renames", "-z"],
    {
      maxBuffer: REPORT_LIMIT,
      encoding: "utf8",
    },
  );
  if (names.error || names.status !== 0 || names.stderr.length > 0)
    return fail(
      "Не удалось получить имена файлов из Git (stderr is not empty или ошибка команды).",
    );
  const result = spawnSync("/usr/bin/env", ["gitleaks", "stdin", "--no-banner", "--redact=100"], {
    input: names.stdout.replaceAll("\0", "\n"),
    stdio: ["pipe", "ignore", "ignore"],
  });
  if (result.status === NOT_INSTALLED) return launchFailure(result);
  return result.error || result.status !== 0 ? fail("Проверка имён файлов не пройдена.") : 0;
}

function scanContents(): Scan {
  return spawnSync(
    "/usr/bin/env",
    [
      "gitleaks",
      ...args,
      "--no-banner",
      "--redact=100",
      "--report-format",
      "json",
      "--report-path",
      "-",
    ],
    {
      encoding: "utf8",
      maxBuffer: REPORT_LIMIT,
      stdio: ["inherit", "pipe", "pipe"],
      env: {
        ...process.env,
        GIT_CONFIG_PARAMETERS:
          `${process.env.GIT_CONFIG_PARAMETERS ?? ""} 'color.diff=false'`.trimStart(),
      },
    },
  );
}

type Scan = SpawnSyncReturns<string>;
function location(item: unknown): string {
  if (!item || typeof item !== "object") throw new Error("Некорректная запись");
  const fields = ["RuleID", "File", "StartLine", "Commit", "Fingerprint"];
  return fields
    .map((name) => {
      const value: unknown = Reflect.get(item, name);
      if (!value) return "";
      return `${name === "StartLine" ? "Line" : name}: ${JSON.stringify(value)}`;
    })
    .filter(Boolean)
    .join(" ");
}

function show(findings: readonly unknown[]): number {
  console.error(`${source}: найдено утечек: ${String(findings.length)} (значения скрыты)`);
  for (const item of findings) console.error(location(item));
  return 1;
}

function fail(message: string): number {
  console.error(message);
  return 1;
}

function launchFailure(scan: Pick<Scan, "error" | "status" | "signal">): number {
  const error: NodeJS.ErrnoException | undefined = scan.error;
  if (scan.status === NOT_INSTALLED || error?.code === "ENOENT") {
    return fail("Установите Gitleaks по инструкции в CONTRIBUTING.md.");
  }
  if (error?.code === "ENOBUFS") {
    return fail("Отчёт Gitleaks больше 64 МиБ. Сократите набор файлов и повторите проверку.");
  }
  const reason = error?.code ?? scan.signal ?? "неизвестная ошибка";
  return fail(`Сбой Gitleaks (${reason}). Проверьте .gitleaks.toml и повторите проверку.`);
}

function exitFailure(status: number): number {
  const reason = status === 0 ? "Некорректный отчёт Gitleaks" : "Сбой Gitleaks";
  return fail(`${reason} (код ${String(status)}). Проверьте .gitleaks.toml и повторите проверку.`);
}

function parseReport(scan: Scan, status: number): number {
  try {
    const findings: unknown = JSON.parse(scan.stdout);
    if (!Array.isArray(findings)) return exitFailure(status);
    if (findings.length > 0) return show(findings);
    return status === 0 ? 0 : exitFailure(status);
  } catch {
    return exitFailure(status);
  }
}

function report(): number {
  const scan = scanContents();
  if (scan.error || scan.status === null || scan.status === NOT_INSTALLED) {
    return launchFailure(scan);
  }
  if (scan.stderr.includes("stderr is not empty")) {
    return fail("Предупреждение Git: stderr is not empty. Проверьте вывод git diff --staged.");
  }
  return parseReport(scan, scan.status);
}
process.exitCode = checkNames() || report();
