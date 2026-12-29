// Перед отправкой сверяем коммит, индекс и файлы на диске.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs, {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  type Mode,
  type PathLike,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

import { gitEnvironment, verifyPushTree } from "../../scripts/check-push-tree.ts";

const script = new URL("../../scripts/check-push-tree.ts", import.meta.url);
const roots: string[] = [];
after(() => {
  roots.forEach((root) => {
    rmSync(root, { recursive: true, force: true });
  });
});

function git(root: string, ...args: string[]): string {
  const result = spawnSync("git", args, { cwd: root, encoding: "utf8", env: gitEnvironment() });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

function fixture(): string {
  const root = mkdtempSync(path.join(tmpdir(), "push-tree-"));
  roots.push(root);
  git(root, "init", "-q");
  git(root, "config", "user.name", "Synthetic");
  git(root, "config", "user.email", "synthetic@example.invalid");
  git(root, "config", "commit.gpgsign", "false");
  git(root, "config", "tag.gpgsign", "false");
  git(root, "config", "core.hooksPath", ".git/hooks");
  mkdirSync(path.join(root, "src"));
  writeFileSync(path.join(root, "src", "lesson.ts"), "export const lesson = 1;\n");
  git(root, "add", ".");
  git(root, "commit", "-qm", "initial");
  return root;
}

function ref(sha: string, name = "main"): string {
  return `refs/heads/${name} ${sha} refs/heads/${name} ${"0".repeat(sha.length)}\n`;
}

function guard(
  root: string,
  input: string,
  env = gitEnvironment(),
): { status: number | null; stderr: string; stdout: string } {
  const result = spawnSync(process.execPath, [fileURLToPath(script)], {
    cwd: root,
    env,
    input,
    encoding: "utf8",
  });
  return { status: result.status, stderr: result.stderr, stdout: result.stdout };
}

function change(root: string): void {
  writeFileSync(path.join(root, "src", "lesson.ts"), "export const lesson = 2;\n");
}

test("clean outgoing refs, including two refs to the same commit, pass", () => {
  const root = fixture();
  const sha = git(root, "rev-parse", "HEAD");
  const input = ref(sha) + ref(sha, "other");
  assert.equal(verifyPushTree(root, input, gitEnvironment()), sha);
  const result = guard(root, input);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, new RegExp(sha, "u"));
});

test("the guard rejects a file replaced while its content is being read", (context) => {
  const root = fixture();
  const file = fs.realpathSync(path.join(root, "src", "lesson.ts"));
  const originalOpen = fs.openSync;
  let replaced = false;
  context.mock.method(fs, "openSync", (target: PathLike, flags: string | number, mode?: Mode) => {
    const descriptor = originalOpen(target, flags, mode);
    if (target === file && !replaced) {
      replaced = true;
      fs.renameSync(file, path.join(root, ".git", "original.ts"));
      change(root);
    }
    return descriptor;
  });
  syncBuiltinESMExports();
  try {
    const input = ref(git(root, "rev-parse", "HEAD"));
    assert.throws(() => verifyPushTree(root, input, gitEnvironment()), /working files differ/u);
    assert.equal(replaced, true);
  } finally {
    context.mock.restoreAll();
    syncBuiltinESMExports();
  }
});

test("Git record separators do not alter tabs or blob text in filenames", () => {
  const root = fixture();
  // Windows does not allow tabs in filenames.
  const name = process.platform === "win32" ? "two blob name.ts" : "two\tthree\tfour blob name.ts";
  const file = path.join(root, name);
  writeFileSync(file, "export {};\n");
  git(root, "add", "--", name);
  git(root, "commit", "-qm", "path example");
  const input = ref(git(root, "rev-parse", "HEAD"));
  const clean = guard(root, input);
  assert.equal(clean.status, 0, clean.stderr);
  writeFileSync(file, "export const lesson = 2;\n");
  const changed = guard(root, input);
  assert.equal(changed.status, 1);
  assert.ok(changed.stderr.includes(name), changed.stderr);
  assert.match(changed.stderr, /working files differ/u);
});

test("wrong, unknown and malformed outgoing refs fail", () => {
  const root = fixture();
  const first = git(root, "rev-parse", "HEAD");
  git(root, "commit", "--allow-empty", "-qm", "second");
  const head = git(root, "rev-parse", "HEAD");
  assert.match(guard(root, ref(head) + ref(first, "other")).stderr, /differs from HEAD/u);
  assert.match(guard(root, ref("f".repeat(head.length))).stderr, /git rev-parse failed/u);
  assert.match(guard(root, "invalid\n").stderr, /malformed/u);
  assert.match(guard(root, ref("0".repeat(head.length))).stderr, /unexpected zero/u);
});

type Mutation = (root: string) => void;
const CHANGES: Readonly<Record<string, readonly [Mutation, RegExp]>> = {
  unstaged: [change, /working files differ/u],
  staged: [
    (root) => {
      change(root);
      git(root, "add", ".");
    },
    /index differs/u,
  ],
  untracked: [
    (root) => {
      writeFileSync(path.join(root, "extra.ts"), "export {};\n");
    },
    /untracked files/u,
  ],
  "intent to add": [
    (root) => {
      writeFileSync(path.join(root, "extra.ts"), "export {};\n");
      git(root, "add", "-N", "extra.ts");
    },
    /index differs/u,
  ],
  "assume unchanged": [
    (root) => {
      git(root, "update-index", "--assume-unchanged", "src/lesson.ts");
      change(root);
    },
    /hidden index flags/u,
  ],
  "skip worktree": [
    (root) => {
      git(root, "update-index", "--skip-worktree", "src/lesson.ts");
      change(root);
    },
    /hidden index flags/u,
  ],
  missing: [
    (root) => {
      rmSync(path.join(root, "src", "lesson.ts"));
    },
    /working files differ/u,
  ],
  "replacement object": [
    (root) => {
      const first = git(root, "rev-parse", "HEAD");
      git(root, "commit", "--allow-empty", "-qm", "replacement");
      git(root, "replace", first, git(root, "rev-parse", "HEAD"));
    },
    /replacement objects/u,
  ],
};

for (const [name, [mutate, problem]] of Object.entries(CHANGES)) {
  test(`the guard stops ${name}`, () => {
    const root = fixture();
    mutate(root);
    const input = ref(git(root, "rev-parse", "HEAD"));
    assert.throws(() => verifyPushTree(root, input, gitEnvironment()), problem);
    const result = guard(root, input);
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stderr, problem);
  });
}

test("the second guard catches an edit during the checks", () => {
  const root = fixture();
  const input = ref(git(root, "rev-parse", "HEAD"));
  assert.equal(guard(root, input).status, 0);
  change(root);
  const result = guard(root, input);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /working files differ/u);
});

test("the second guard catches a new commit during the checks", () => {
  const root = fixture();
  const input = ref(git(root, "rev-parse", "HEAD"));
  assert.equal(guard(root, input).status, 0);
  git(root, "commit", "--allow-empty", "-qm", "second");
  assert.match(guard(root, input).stderr, /differs from HEAD/u);
});

test("an annotated tag resolves to the same outgoing commit", () => {
  const root = fixture();
  git(root, "tag", "-am", "synthetic tag", "v1");
  const tag = git(root, "rev-parse", "v1");
  assert.equal(guard(root, ref(tag, "v1")).status, 0);
});

test("a Git deletion is not mistaken for a commit", () => {
  const root = fixture();
  const sha = git(root, "rev-parse", "HEAD");
  assert.equal(guard(root, `(delete) ${"0".repeat(sha.length)} refs/heads/old ${sha}\n`).status, 0);
});

function assertCrLfIsClean(root: string): void {
  const file = path.join(root, "src", "lesson.ts");
  rmSync(file);
  git(root, "checkout-index", "--force", "--all");
  assert.equal(readFileSync(file, "utf8"), "export const lesson = 1;\r\n");
  git(root, "add", "src/lesson.ts");
  assert.equal(
    git(root, "rev-parse", ":src/lesson.ts"),
    git(root, "rev-parse", "HEAD:src/lesson.ts"),
  );
  assert.equal(git(root, "status", "--porcelain"), "");
  const sha = git(root, "rev-parse", "HEAD");
  assert.equal(verifyPushTree(root, ref(sha), gitEnvironment()), sha);
  assert.equal(guard(root, ref(sha)).status, 0);

  writeFileSync(file, "export const lesson = 2;\r\n");
  const changed = guard(root, ref(sha));
  assert.equal(changed.status, 1);
  assert.match(changed.stderr, /working files differ.*src\/lesson\.ts/u);
}

test("Git line ending attribute allows CRLF but not real changes", () => {
  const root = fixture();
  writeFileSync(path.join(root, ".gitattributes"), "*.ts text eol=crlf\n");
  git(root, "add", ".gitattributes");
  git(root, "commit", "-qm", "normalize endings");
  assertCrLfIsClean(root);
});

test("core.autocrlf allows Git's clean checkout but detects changed CRLF content", () => {
  const root = fixture();
  git(root, "config", "core.autocrlf", "true");
  assertCrLfIsClean(root);
});

test("a binary attribute does not permit CRLF differences", () => {
  const root = fixture();
  writeFileSync(path.join(root, ".gitattributes"), "*.bin -text\n");
  const file = path.join(root, "sample.bin");
  writeFileSync(file, Buffer.from([0, 65, 10]));
  git(root, "add", ".gitattributes", "sample.bin");
  git(root, "commit", "-qm", "binary example");
  writeFileSync(file, Buffer.from([0, 65, 13, 10]));
  const result = guard(root, ref(git(root, "rev-parse", "HEAD")));
  assert.equal(result.status, 1);
  assert.match(result.stderr, /sample\.bin/u);
});

for (const driver of ["guard-check", "unspecified", "unset"]) {
  test(`a changed file cannot run the configured filter ${driver}`, () => {
    const root = fixture();
    writeFileSync(path.join(root, ".gitattributes"), `*.ts filter=${driver}\n`);
    git(root, "add", ".gitattributes");
    git(root, "commit", "-qm", "filter attribute");
    git(root, "config", `filter.${driver}.clean`, "echo ran > .git/guard-filter-ran; cat");
    writeFileSync(path.join(root, "src", "lesson.ts"), "export const lesson = 1;\r\n");
    const result = guard(root, ref(git(root, "rev-parse", "HEAD")));
    assert.equal(result.status, 1);
    assert.match(result.stderr, /src\/lesson\.ts/u);
    assert.equal(existsSync(path.join(root, ".git", "guard-filter-ran")), false);
  });
}

test("the guard reports staged, changed, missing and untracked files together", () => {
  const root = fixture();
  writeFileSync(path.join(root, "src", "other.ts"), "export const other = 1;\n");
  writeFileSync(path.join(root, "src", "missing.ts"), "export {};\n");
  git(root, "add", ".");
  git(root, "commit", "-qm", "additional files");
  change(root);
  git(root, "add", "src/lesson.ts");
  writeFileSync(path.join(root, "src", "other.ts"), "export const other = 2;\n");
  rmSync(path.join(root, "src", "missing.ts"));
  writeFileSync(path.join(root, "extra.ts"), "export {};\n");
  const result = guard(root, ref(git(root, "rev-parse", "HEAD")));
  assert.equal(result.status, 1);
  for (const file of ["src/lesson.ts", "src/other.ts", "src/missing.ts", "extra.ts"])
    assert.ok(result.stderr.includes(file), `${file}: ${result.stderr}`);
  assert.match(result.stderr, /index differs/u);
  assert.match(result.stderr, /working files differ/u);
  assert.match(result.stderr, /untracked files/u);
});

test("a Git environment override cannot select a different index", () => {
  const root = fixture();
  const alternate = path.join(root, ".git", "alternate-index");
  copyFileSync(path.join(root, ".git", "index"), alternate);
  const input = ref(git(root, "rev-parse", "HEAD"));
  const result = guard(root, input, { ...gitEnvironment(), GIT_INDEX_FILE: alternate });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /effective Git index differs/u);
});

test("a Git environment override cannot select a different work tree", () => {
  const root = fixture();
  const other = fixture();
  const input = ref(git(root, "rev-parse", "HEAD"));
  const result = guard(root, input, { ...gitEnvironment(), GIT_WORK_TREE: other });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /effective Git work tree/u);
});

test("deletion-only input does not check dirty disk, mixed input still does", () => {
  const root = fixture();
  const sha = git(root, "rev-parse", "HEAD");
  const deletion = `(delete) ${"0".repeat(sha.length)} refs/heads/old ${sha}\n`;
  writeFileSync(path.join(root, "extra.ts"), "export {};\n");
  const deleted = guard(root, deletion + deletion.replace("old", "other"));
  assert.equal(deleted.status, 0, deleted.stderr);
  assert.match(deleted.stdout, /deletion-only/u);
  assert.match(guard(root, deletion + ref(sha)).stderr, /untracked files/u);
  assert.match(guard(root, ref(sha) + deletion).stderr, /untracked files/u);
});

test("empty or malformed deletion input never skips the tree check", () => {
  const root = fixture();
  const sha = git(root, "rev-parse", "HEAD");
  const zero = "0".repeat(sha.length);
  assert.equal(guard(root, "").status, 1);
  assert.equal(guard(root, "\n").status, 1);
  assert.equal(guard(root, `(delete) ${zero} not-a-ref ${sha}\n`).status, 1);
  assert.equal(guard(root, `(delete) ${zero} other/old ${sha}\n`).status, 1);
  assert.equal(guard(root, `(delete) ${zero} refs/heads/old ${zero}\n`).status, 1);
  assert.equal(guard(root, `(delete) ${sha} refs/heads/old ${sha}\n`).status, 1);
  assert.equal(guard(root, `(delete) ${zero} refs/heads/old ${sha}\ninvalid\n`).status, 1);
});
