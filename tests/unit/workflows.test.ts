// При создании запроса на слияние GitHub не должен повторять локальные проверки.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { parse } from "yaml";

import { ROOT } from "../../scripts/lib/site.ts";

const WORKFLOWS = path.join(ROOT, ".github/workflows");

/** Только этот процесс может запускаться автоматически раз в неделю. */
const SELF = { file: "codeql.yml", cron: "57 4 * * 1" };

function triggers(source: string): string[] {
  const { on } = parse(source) as { on: Record<string, unknown> };
  return Object.keys(on);
}

/** Учитываем разные варианты записи расписания cron. */
function crons(source: string): string[] {
  const { on } = parse(source) as { on?: { schedule?: { cron?: string | string[] }[] } };
  return (on?.schedule ?? []).flatMap((entry) => entry.cron ?? []);
}

/** Пустая строка означает, что способ запуска разрешён. */
function triggerProblem(file: string, source: string): string {
  const events = triggers(source);
  if (file === SELF.file) {
    return selfRuns(events, crons(source))
      ? ""
      : `${file}: expected workflow_dispatch and one weekly cron`;
  }
  return handOnly(events) ? "" : `${file}: only workflow_dispatch may start it`;
}

function handOnly(events: string[]): boolean {
  return events.length === 1 && events[0] === "workflow_dispatch";
}

/** Допускаем ручной запуск и ровно одно еженедельное расписание. */
function selfRuns(events: string[], lines: string[]): boolean {
  const start = [...events].sort().join("+");
  return start === "schedule+workflow_dispatch" && lines.length === 1 && lines[0] === SELF.cron;
}

test("every workflow starts by hand; only CodeQL also runs weekly", async () => {
  const files = await readdir(WORKFLOWS);
  assert.ok(files.includes(SELF.file));
  const sources = await Promise.all(
    files.map(async (file) => [file, await readFile(path.join(WORKFLOWS, file), "utf8")] as const),
  );
  assert.deepEqual(
    sources.map(([file, source]) => triggerProblem(file, source)).filter((line) => line !== ""),
    [],
  );
});

test("a schedule of another workflow is noticed", () => {
  const foreign = 'on:\n  workflow_dispatch:\n  schedule:\n    - cron: "57 4 * * 1"\n';
  assert.match(triggerProblem("ci.yml", foreign), /only workflow_dispatch/u);
});

test("a second trigger is noticed after an empty line or a comment", () => {
  const source = "on:\n  workflow_dispatch:\n\n# note\n  pull_request:\n";
  assert.deepEqual(triggers(source), ["workflow_dispatch", "pull_request"]);
});

// Браузерные проверки запускаем после завершения остальных параллельных проверок.
const NON_BROWSER = [
  "format",
  "lint",
  "typecheck",
  "layers",
  "ls-lint",
  "unused",
  "copies",
  "spell",
  "standards-verify",
  "scan:history",
  "test-site",
] as const;

const SCRIPTS: Readonly<Record<string, string>> = {
  "standards-verify": "standards:verify",
  "test-site": "test:site",
};

function job(name: string, script = name): { name: string; files: string; run: string } {
  return { name, files: "echo package.json", run: `: {files} && node --run ${script}` };
}

function treeGuard(name: string): object {
  return {
    name,
    files: "echo package.json",
    use_stdin: true,
    run: ": {files} && node scripts/check-push-tree.ts",
  };
}

test("Перед отправкой проверка истории и остальные проверки выполняются до запуска браузера", async () => {
  const source = await readFile(path.join(ROOT, "lefthook.yml"), "utf8");
  const config = parse(source) as Record<string, unknown>;
  assert.deepEqual(config["pre-push"], {
    piped: true,
    jobs: [
      treeGuard("outgoing-tree-before"),
      {
        name: "non-browser",
        group: {
          parallel: true,
          jobs: NON_BROWSER.map((name) => job(name, SCRIPTS[name] ?? name)),
        },
      },
      job("quick-e2e", "test:e2e:quick"),
      treeGuard("outgoing-tree-after"),
    ],
  });
});
