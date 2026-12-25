// Lint check: BSL Language Server analyzes the dump, any finding is an error.
import { readFileSync, rmSync } from "node:fs";
import path from "node:path";

import {
  fail,
  firstLine,
  INSTALL_HINT,
  listBsl,
  printAll,
  requireFile,
  run,
  tempFolder,
  type Tools,
} from "./core.ts";

interface Diagnostic {
  readonly code?: string;
  readonly message?: string;
  readonly range?: { readonly start?: { readonly line?: number } };
}

interface FileReport {
  readonly path?: string;
  readonly diagnostics?: Diagnostic[];
}

interface BslReport {
  readonly fileinfos?: FileReport[];
}

export interface LintOutcome {
  readonly ok: boolean;
  /** Codes of the diagnostics the linter gave, so a self-test can demand a concrete rule. */
  readonly codes: readonly string[];
}

function lintArgs(jar: string, sourceDir: string, outDir: string): string[] {
  return [
    "-jar",
    jar,
    "analyze",
    "--silent",
    "--srcDir",
    sourceDir,
    "--outputDir",
    outDir,
    "--reporter",
    "json",
  ];
}

function readReport(outDir: string): BslReport {
  const reportFile = requireFile(
    path.join(outDir, "bsl-json.json"),
    "линтер не вернул отчёт (bsl-json.json).",
  );
  const text = readFileSync(reportFile, "utf8").trim();
  if (text === "") fail("Линтер вернул пустой отчёт.");
  return JSON.parse(text) as BslReport;
}

function diagnosticLines(report: BslReport): string[] {
  return (report.fileinfos ?? []).flatMap((info) =>
    (info.diagnostics ?? []).map(
      (diagnostic) =>
        `${info.path ?? "?"}:${String((diagnostic.range?.start?.line ?? 0) + 1)} [${diagnostic.code ?? "?"}] ${diagnostic.message ?? ""}`,
    ),
  );
}

function codesOf(report: BslReport): string[] {
  return (report.fileinfos ?? []).flatMap((info) =>
    (info.diagnostics ?? []).map((diagnostic) => diagnostic.code ?? "?"),
  );
}

function lintProblems(report: BslReport, expectedFiles: number): string[] {
  const infos = report.fileinfos ?? [];
  if (infos.length === 0) return ["Линтер вернул пустой отчёт: ни один файл не обработан."];
  const problems: string[] = [];
  if (infos.length !== expectedFiles) {
    problems.push(
      `Отчёт содержит ${String(infos.length)} файлов, ожидалось ${String(expectedFiles)}.`,
    );
  }
  problems.push(...diagnosticLines(report));
  return problems;
}

export function checkLint(sourceDir: string, tools: Tools): LintOutcome {
  const jar = requireFile(tools.lintJar, INSTALL_HINT);
  const outDir = tempFolder("order-phone-lint-");
  try {
    const result = run(tools.java, lintArgs(jar, sourceDir, outDir));
    if (result.status !== 0) {
      console.error(`Линтер завершился с кодом ${result.status}: ${firstLine(result.stderr)}`);
      return { ok: false, codes: [] };
    }
    const report = readReport(outDir);
    const problems = lintProblems(report, listBsl(sourceDir).length);
    printAll(problems);
    if (problems.length > 0) return { ok: false, codes: codesOf(report) };
    console.log("Линтер: замечаний нет.");
    return { ok: true, codes: [] };
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
}
