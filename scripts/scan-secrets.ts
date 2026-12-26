// Даже после маскировки совпадения рядом могут остаться открытые данные для входа.
import { spawnSync } from "node:child_process";

const NOT_INSTALLED = 127;
const REPORT_LIMIT = 67_108_864; // 64 MiB

const [, , source = "индекс", ...args] = process.argv;
const scan = spawnSync(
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

function launchFailure(error: NodeJS.ErrnoException | undefined): number {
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

function parseReport(status: number): number {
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
  if (scan.error || scan.status === null || scan.status === NOT_INSTALLED) {
    return launchFailure(scan.error);
  }
  if (scan.stderr.includes("stderr is not empty")) {
    return fail("Предупреждение Git: stderr is not empty. Проверьте вывод git diff --staged.");
  }
  return parseReport(scan.status);
}
process.exitCode = report();
