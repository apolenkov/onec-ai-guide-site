import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

const root = resolve(import.meta.dirname, "..", "..");
const bytes = 18;

for (const [setting, scenario] of [
  ["color.ui", "имя и строка"],
  ["color.diff", "имя файла"],
  ["command", "имя папки"],
  ["warning", "переименование"],
] as const) {
  test(`Проверка индекса при ${setting}, сценарий «${scenario}»`, () => {
    const cwd = mkdtempSync(join(tmpdir(), "staged-scan-"));
    const env = {
      ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_"))),
      GIT_CONFIG_GLOBAL: "/dev/null",
      GIT_CONFIG_SYSTEM: "/dev/null",
    };
    const git = (...args: string[]) => execFileSync("git", args, { cwd, env, stdio: "pipe" });
    const scan = (expected: number, parameters = "") => {
      const result = spawnSync(
        join(root, "node_modules/.bin/lefthook"),
        ["run", "pre-commit", "--job", "secrets", "--no-auto-install"],
        { cwd, env: { ...env, GIT_CONFIG_PARAMETERS: parameters }, encoding: "utf8" },
      );
      assert.equal(result.status, expected);
      return result.stdout + result.stderr;
    };
    try {
      installHook(cwd);
      git("init", "-q");
      checkNames({ cwd, git, scan }, scenario);
      const file = join(cwd, "example.txt");
      if (setting.startsWith("color.")) git("config", setting, "always");
      if (setting !== "warning") {
        const { text, values } = sample();
        writeFileSync(file, text);
        git("add", ".");
        verifySafe(scan(1), values);
        const marker = ["gh", "p_", randomBytes(bytes).toString("hex")].join("");
        writeFileSync(file, `sample=${marker}\n`);
        git("add", ".");
        const output = scan(1, setting === "command" ? "'color.diff=always'" : "");
        assert.ok(output.includes("найдено утечек:") && !output.includes(marker));
        return;
      }
      writeFileSync(file, "public\n");
      git("add", ".");
      scan(0);
      writeFileSync(join(cwd, ".git/info/attributes"), "!neg text\n");
      assert.ok(scan(1).includes("stderr is not empty"));
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });
}

for (const action of ["удалить файл", "удалить папку", "сменить имя"]) {
  test(`Индекс и история допускают исправление имени, ${action}`, () => {
    const cwd = mkdtempSync(join(tmpdir(), "cleanup-"));
    const env = {
      ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_"))),
      GIT_CONFIG_GLOBAL: "/dev/null",
      GIT_CONFIG_SYSTEM: "/dev/null",
    };
    const git = (...args: string[]) => execFileSync("git", args, { cwd, env, stdio: "pipe" });
    try {
      git("init", "-q");
      git("config", "user.name", "Test");
      git("config", "user.email", "test@example.org");
      const marker = ["gh", "p_", randomBytes(bytes).toString("hex")].join("");
      const folder = action === "удалить папку";
      if (folder) mkdirSync(join(cwd, marker));
      writeFileSync(join(cwd, folder ? `${marker}/notes.txt` : marker), "public\n");
      git("add", ".");
      git("commit", "-qm", "основа");
      if (action === "сменить имя") git("mv", marker, "ordinary.txt");
      else git("rm", "-qr", marker);
      checkRange(cwd, "--staged", "");
      git("commit", "-qm", "правка");
      checkRange(cwd, "--log-opts=HEAD~1..HEAD", "");
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });
}

function fileSample(scenario: string, marker: string): { name: string; content: string } {
  return {
    name: scenario === "имя папки" ? `${marker}/notes.txt` : `${marker}.txt`,
    content: scenario === "имя и строка" ? marker : "public",
  };
}

function checkNames(
  {
    cwd,
    git,
    scan,
  }: { cwd: string; git: (...items: string[]) => unknown; scan: (expected: number) => string },
  scenario: string,
): void {
  const marker = ["gh", "p_", randomBytes(bytes).toString("hex")].join("");
  const { name, content } = fileSample(scenario, marker);
  if (scenario === "имя папки") mkdirSync(join(cwd, marker));
  writeFileSync(join(cwd, "ordinary.txt"), "public\n");
  git("add", "ordinary.txt");
  scan(0);
  if (scenario === "переименование") {
    git("-c", "user.name=Test", "-c", "user.email=test@example.org", "commit", "-qm", "начало");
    checkRange(cwd, "--staged", "");
    git("mv", "ordinary.txt", name);
  } else {
    writeFileSync(join(cwd, name), content);
    git("add", name);
  }
  const output = scan(1);
  assert.ok(!output.includes(marker));
  assert.ok(!output.includes("Fingerprint"));
  assert.ok(output.includes("Проверка имён файлов не пройдена"));
  if (scenario === "переименование") {
    git(
      "-c",
      "user.name=Test",
      "-c",
      "user.email=test@example.org",
      "commit",
      "-qm",
      "переименование",
    );
    checkRange(cwd, "--verbose", "Проверка имён файлов не пройдена.");
    checkRange(cwd, "--log-opts=HEAD~1..HEAD", "Проверка имён файлов не пройдена.");
    checkRange(
      cwd,
      "--log-opts=missing..HEAD",
      "Не удалось получить имена файлов из Git (stderr is not empty или ошибка команды).",
    );
    git("reset", "--soft", "HEAD~1");
  }
  git("rm", "-qrf", "--cached", ".");
  rmSync(join(cwd, name));
}

function checkRange(cwd: string, range: string, message: string): void {
  const result = spawnSync(
    process.execPath,
    [join(root, "scripts/scan-secrets.ts"), "проверка", "git", range],
    {
      cwd,
      encoding: "utf8",
      env: Object.fromEntries(
        Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")),
      ),
    },
  );
  assert.equal(result.status, message ? 1 : 0);
  assert.equal(result.stdout + result.stderr, message ? `${message}\n` : "");
}

const PASSWORD_BYTES = 6;
const BODY_BYTES = 64;
const TOKEN_BYTES = 18;
const sample = () => {
  const password = randomBytes(PASSWORD_BYTES).toString("hex");
  const token = ["gh", "p_", randomBytes(TOKEN_BYTES).toString("hex")].join("");
  const body = randomBytes(BODY_BYTES).toString("base64");
  const label = ["PRIVATE", "KEY"].join(" ");
  const text = [
    `curl -u "user:${password}" -H "Authorization: Bearer ${token}"`,
    `login ${password} -----BEGIN ${label}-----`,
    body,
    `-----END ${label}-----`,
  ].join("\n");
  return { text, values: [password, token, body] };
};
function verifySafe(output: string, values: readonly string[]): void {
  for (const value of values) assert.ok(!output.includes(value), "Раскрыто соседнее значение");
  assert.ok(!/\b(?:Finding|Match|Secret):/u.test(output), "Раскрыт контекст");
  assert.ok(output.includes("RuleID") && output.includes("private-key"));
  assert.ok(/Line:\s*1\b/u.test(output));
}

function installHook(cwd: string): void {
  mkdirSync(join(cwd, "scripts"), { recursive: true });
  for (const file of ["lefthook.yml", "scripts/scan-secrets.ts"])
    copyFileSync(join(root, file), join(cwd, file));
}

const failures = [
  ["неверная запись", "echo '[null]'", /Некорректный отчёт Gitleaks.*код 0.*\.gitleaks\.toml/u],
  [
    "предупреждение Git",
    "echo 'stderr is not empty' >&2; echo '[]'",
    /Предупреждение Git: stderr is not empty/u,
  ],
  ["нет программы", "", /Установите Gitleaks.*CONTRIBUTING\.md/u],
  ["ошибка настроек", "config", /Сбой Gitleaks.*код [1-9]\d{0,2}.*\.gitleaks\.toml/u],
  ["сигнал", "kill -TERM $$", /SIGTERM.*\.gitleaks\.toml/u],
  ["пустой список при ошибке", "echo '[]'; exit 126", /код 126.*\.gitleaks\.toml/u],
  ["неверный JSON", "echo invalid", /Некорректный отчёт Gitleaks.*код 0.*\.gitleaks\.toml/u],
  ["ответ не массив", "echo '{}'", /Некорректный отчёт Gitleaks.*код 0.*\.gitleaks\.toml/u],
  [
    "большой отчёт",
    `printf '[{"RuleID":"sample","StartLine":7,"Match":"%1100000s"}]' x; exit 1`,
    /RuleID: "sample" Line: 7/u,
  ],
  ["переполнение буфера", "printf '%67108865s' x", /Отчёт Gitleaks больше 64 МиБ/u],
] as const;

const executableMode = 0o755;
function prepareScanner(cwd: string, command: string): void {
  writeFileSync(join(cwd, "git"), "#!/bin/sh\nexit 0\n", { mode: executableMode });
  if (command === "config") writeFileSync(join(cwd, ".gitleaks.toml"), "rules = [raw-diagnostic");
  else if (command !== "")
    writeFileSync(
      join(cwd, "gitleaks"),
      `#!/bin/sh\nif [ "$1" = stdin ]; then exit 0; fi\necho raw-diagnostic >&2\n${command}\n`,
      {
        mode: executableMode,
      },
    );
}

function scanOutput(cwd: string, command: string, clean = false): string {
  const config = command === "config";
  prepareScanner(cwd, command);
  const args = config
    ? ["stdin", "--config", ".gitleaks.toml"]
    : ["git", "--pre-commit", "--staged"];
  const result = spawnSync(
    process.execPath,
    [join(root, "scripts/scan-secrets.ts"), "индекс", ...args],
    {
      cwd,
      encoding: "utf8",
      input: "",
      env: config ? process.env : { ...process.env, PATH: cwd },
    },
  );
  assert.equal(result.signal, null);
  if (clean) assert.equal(result.status, 0);
  else assert.ok(result.status !== null && result.status !== 0, "Проверка должна отклонить коммит");
  return result.stdout + result.stderr;
}
for (const [name, command, reason] of failures) {
  test(`Причина отказа: ${name}`, () => {
    const cwd = mkdtempSync(join(tmpdir(), "scan-failure-"));
    try {
      const output = scanOutput(cwd, command);
      assert.ok(!output.includes("raw-diagnostic"));
      assert.ok(reason.test(output), "Нет безопасного объяснения причины отказа");
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });
}

test("Пустой список принят без вывода диагностики", () => {
  const cwd = mkdtempSync(join(tmpdir(), "clean-report-"));
  try {
    assert.equal(scanOutput(cwd, "echo '[]'", true), "");
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test("Ошибка запуска без сигнала не раскрывает сообщение операционной системы", () => {
  const source = [
    'import child from "node:child_process";',
    'import { syncBuiltinESMExports } from "node:module";',
    'child.spawnSync = () => ({status: null, signal: null, error: new Error("raw-diagnostic")});',
    "syncBuiltinESMExports();",
    'await import("./scripts/scan-secrets.ts");',
  ].join("\n");
  const result = spawnSync(process.execPath, ["--input-type=module", "-e", source], {
    cwd: root,
    encoding: "utf8",
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Сбой Gitleaks .*неизвестная ошибка/u);
  assert.ok(!(result.stdout + result.stderr).includes("raw-diagnostic"));
});
