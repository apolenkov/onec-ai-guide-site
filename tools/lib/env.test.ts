// Tests of environment helpers: empty-value fallbacks and GIT_* cleared for child git commands.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { valueOr, withoutGitEnv } from "./env.ts";

const SHA = /^[0-9a-f]{40}$/u;
const IDENTITY = ["-c", "user.name=Test", "-c", "user.email=test@example.invalid"];

function git(cwd: string, args: string[], env: NodeJS.ProcessEnv = withoutGitEnv()): string {
  return execFileSync("git", args, { cwd, env, encoding: "utf8" });
}

function commitAll(cwd: string, env: NodeJS.ProcessEnv): string {
  git(cwd, ["add", "file.txt"], env);
  git(cwd, [...IDENTITY, "commit", "-q", "-m", "test: fixture"], env);
  return git(cwd, ["rev-parse", "HEAD"], env).trim();
}

function makeFixture(cwd: string, env: NodeJS.ProcessEnv): string {
  writeFileSync(join(cwd, "file.txt"), "fixture\n");
  git(cwd, ["init", "-q"], env);
  return commitAll(cwd, env);
}

function makeSubstitute(repo: string): void {
  git(repo, ["init", "-q", "-b", "main"]);
  git(repo, [...IDENTITY, "commit", "-q", "--allow-empty", "-m", "first"]);
  git(repo, [...IDENTITY, "commit", "-q", "--allow-empty", "-m", "second"]);
}

function snapshot(repo: string): Record<string, string> {
  const gitDir = join(repo, ".git");
  return Object.fromEntries(
    ["config", "HEAD", "refs/heads/main"].map((path) => [
      path,
      readFileSync(join(gitDir, path), "utf8"),
    ]),
  );
}

test("пустое значение окружения считается незаданным", () => {
  assert.equal(valueOr(undefined, "запасное"), "запасное");
  assert.equal(valueOr("", "запасное"), "запасное");
  assert.equal(valueOr("заданное", "запасное"), "заданное");
});

test("withoutGitEnv drops every GIT_ variable and keeps the rest", () => {
  const env = withoutGitEnv({
    PATH: "/bin",
    HOME: "/home/test",
    GIT_DIR: "/tmp/repo.git",
    GIT_WORK_TREE: "/tmp/work",
  });
  assert.deepEqual(env, { PATH: "/bin", HOME: "/home/test" });
});

test("a fixture under a hook GIT_DIR commits in its own repository and leaves GIT_DIR intact", (t) => {
  const base = mkdtempSync(join(tmpdir(), "git-env-"));
  t.after(() => {
    rmSync(base, { recursive: true, force: true });
  });
  const substitute = join(base, "substitute");
  const fixture = join(base, "fixture");
  mkdirSync(substitute);
  mkdirSync(fixture);
  makeSubstitute(substitute);
  const before = snapshot(substitute);
  const previous = process.env.GIT_DIR;
  process.env.GIT_DIR = join(substitute, ".git");
  try {
    assert.match(makeFixture(fixture, withoutGitEnv()), SHA);
  } finally {
    if (previous === undefined) delete process.env.GIT_DIR;
    else process.env.GIT_DIR = previous;
  }
  assert.deepEqual(snapshot(substitute), before);
});
