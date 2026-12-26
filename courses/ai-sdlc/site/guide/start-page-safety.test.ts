// Run the copied shell blocks against synthetic commands, never against a real installer or service.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { test, type TestContext } from "node:test";

import { textOfHtml } from "../../../../scripts/lib/html.ts";
import { startPages } from "./pages/start.ts";

function copiedBlock(output: string, marker: string): string {
  const html = startPages.find((page) => page.output === output)?.main ?? "";
  const block = [
    ...html.matchAll(
      /<div class="commands(?: ps)?" data-copy>[\s\S]*?<pre[^>]*><code>([\s\S]*?)<\/code>/gu,
    ),
  ]
    .map(([, code = ""]) => textOfHtml(code))
    .find((code) => code.includes(marker));
  assert.ok(block, `${output}: ${marker}`);
  return block;
}

const POSIX = ["start.html", "start-debian.html"];
const WINDOWS = "start-windows.html";
const RECEIPT = "Проверено строк: 4; наборов входных данных функции: 8; пропусков: 0.";
const OLD_RECEIPT = "Проверено строк: 3; наборов входных данных функции: 6; пропусков: 0.";

function fixture(context: TestContext): string {
  const root = mkdtempSync(path.join(tmpdir(), "lesson-shell-"));
  context.after(() => {
    rmSync(root, { recursive: true, force: true });
  });
  for (const folder of ["bin", "onec-start/onescript/bin"])
    mkdirSync(path.join(root, folder), { recursive: true });
  writeFileSync(
    path.join(root, "bin/git"),
    `#!/bin/sh
printf 'git %s\n' "$*"
if [ "$1" = clone ]; then
  if [ -e onec-ai-guide-site ]; then echo 'clone failed' >&2; exit 1; fi
  mkdir -p onec-ai-guide-site/examples/order-address
  echo sample > onec-ai-guide-site/examples/order-address/sample.txt
fi
`,
    { mode: 0o700 },
  );
  writeFileSync(
    path.join(root, "bin/docker"),
    `#!/bin/sh
printf 'docker %s\n' "$*"
if [ "$*" = 'compose up -d' ]; then exit "$UP_EXIT"; fi
`,
    { mode: 0o700 },
  );
  writeFileSync(
    path.join(root, "onec-start/onescript/bin/oscript"),
    `#!/bin/sh
printf '%s\n' "$RECEIPT"
exit "$TEST_EXIT"
`,
    { mode: 0o700 },
  );
  return root;
}

function shell(root: string, input: string, extra: Record<string, string> = {}) {
  return spawnSync("sh", ["-c", input], {
    cwd: path.join(root, "onec-start"),
    env: {
      ...process.env,
      HOME: root,
      PATH: `${path.join(root, "bin")}:${process.env.PATH ?? ""}`,
      RECEIPT: RECEIPT,
      TEST_EXIT: "0",
      UP_EXIT: "0",
      ...extra,
    },
    encoding: "utf8",
  });
}

function checkSetup(output: string): void {
  for (const marker of ["curl -LO", "onescript/bin/oscript -version"]) {
    const lines = copiedBlock(output, marker).split("\n");
    assert.ok(
      lines.slice(0, -1).every((line) => line.endsWith("&&")),
      marker,
    );
  }
}

test("the copied first exercise refuses either existing folder before clone", (context) => {
  for (const output of POSIX) {
    const command = copiedBlock(output, "git clone --depth 1");
    checkSetup(output);
    for (const folder of ["onec-ai-guide-site", "order-address"]) {
      const root = fixture(context);
      mkdirSync(path.join(root, "onec-start", folder));
      const result = shell(root, command);
      assert.notEqual(result.status, 0, result.stdout);
      assert.doesNotMatch(result.stdout, /git clone/u);
      assert.ok(!existsSync(path.join(root, "onec-start/order-address/order-address")));
    }
    const root = fixture(context);
    const result = shell(root, command, { RECEIPT: OLD_RECEIPT });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /git commit -m/u);
    const repeated = shell(root, command);
    assert.notEqual(repeated.status, 0, repeated.stdout);
    assert.doesNotMatch(repeated.stdout, /git clone|git commit/u);
    assert.ok(!existsSync(path.join(root, "onec-start/order-address/order-address")));
  }
  for (const marker of ["curl.exe -LO", "Expand-Archive"]) {
    const block = copiedBlock(WINDOWS, marker);
    assert.ok(block.includes('$ErrorActionPreference = "Stop"'));
    assert.ok(block.includes("$LASTEXITCODE"));
  }
  const windows = copiedBlock(WINDOWS, "git clone --depth 1");
  assert.match(
    windows,
    /Test-Path[\s\S]*onec-ai-guide-site[\s\S]*Test-Path[\s\S]*order-address[\s\S]*throw[\s\S]*git clone/u,
  );
  assert.ok(
    windows
      .split("\n")
      .find((line) => line.includes("git clone"))
      ?.includes("$LASTEXITCODE"),
  );
});

test("the copied save block refuses a failed or old test and commits the fourth case", (context) => {
  for (const output of POSIX) {
    const command = copiedBlock(output, "git commit -am");
    for (const [receipt, status, accepted] of [
      [RECEIPT, "1", false],
      [OLD_RECEIPT, "0", false],
      [RECEIPT, "0", true],
    ] as const) {
      const root = fixture(context);
      mkdirSync(path.join(root, "onec-start/order-address"));
      const result = shell(root, command, { RECEIPT: receipt, TEST_EXIT: status });
      assert.equal(result.status === 0, accepted, result.stdout);
      assert.equal(result.stdout.includes("git commit -am"), accepted, result.stdout);
    }
  }
  const windows = copiedBlock(WINDOWS, "git commit -am");
  assert.ok(windows.includes("$status = $LASTEXITCODE"));
  assert.match(windows, /throw[\s\S]*git commit -am/u);
  const pattern = /\$result -match '([^']+)'/u.exec(windows)?.[1];
  assert.ok(pattern);
  const receiptPattern = new RegExp(pattern, "u");
  assert.match(RECEIPT, receiptPattern);
  assert.match("????: 4; ?????: 8; ???: 0.", receiptPattern);
  assert.doesNotMatch(OLD_RECEIPT, receiptPattern);
  assert.doesNotMatch("????: 4; ?????: 8; ???: 1.", receiptPattern);
  assert.doesNotMatch("text: 4; text: 8; text: 0", receiptPattern);
  assert.match(windows, /if \(\$status -ne 0 -or -not \(\$result -match/u);
});

test("the copied container launch does not open the log after a failed start", (context) => {
  for (const output of POSIX) {
    const command = copiedBlock(output, "docker compose up -d");
    const root = fixture(context);
    mkdirSync(path.join(root, "onec-start/onec-ai-guide-site/examples/onec-docker"), {
      recursive: true,
    });
    const refused = shell(root, command, { UP_EXIT: "1" });
    assert.notEqual(refused.status, 0, refused.stdout);
    assert.doesNotMatch(refused.stdout, /docker compose logs/u);
    assert.match(shell(root, command).stdout, /docker compose up -d\ndocker compose logs -f/u);
  }
  const windows = copiedBlock(WINDOWS, "docker compose up -d");
  const up = windows.split("\n").find((line) => line.includes("docker compose up -d"));
  assert.ok(up?.includes("$LASTEXITCODE") && up.includes("throw"));
  assert.match(windows, /throw[\s\S]*docker compose logs -f/u);
});
