// Guard the checked files before and after the native pre-push checks.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readlinkSync, realpathSync } from "node:fs";
import path from "node:path";
import process from "node:process";

const SHA = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/u;
const ZERO = /^0+$/u;
const MAX_OUTPUT = 16777216; // 16 MiB for Git tree and index records.
const REF_FIELDS = 4;
const EXECUTABLE_BIT = 0o100;
const SHA1_LENGTH = 40;
const BLOB = /^(100644|100755|120000) blob ((?:[0-9a-f]{40}|[0-9a-f]{64}))\t([\s\S]+)$/u;

// Native Git hooks can inherit repository-specific variables. Never use a different
// repository or index selected by the invoking process.
const GIT_LOCAL_ENV = new Set([
  "GIT_ALTERNATE_OBJECT_DIRECTORIES",
  "GIT_CONFIG",
  "GIT_CONFIG_PARAMETERS",
  "GIT_CONFIG_COUNT",
  "GIT_OBJECT_DIRECTORY",
  "GIT_DIR",
  "GIT_WORK_TREE",
  "GIT_IMPLICIT_WORK_TREE",
  "GIT_GRAFT_FILE",
  "GIT_INDEX_FILE",
  "GIT_NO_REPLACE_OBJECTS",
  "GIT_REPLACE_REF_BASE",
  "GIT_PREFIX",
  "GIT_SHALLOW_FILE",
  "GIT_COMMON_DIR",
]);

export function gitEnvironment(): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !GIT_LOCAL_ENV.has(name)),
  );
}

function git(root: string, args: readonly string[], env = gitEnvironment()): string {
  const result = spawnSync("git", ["--no-replace-objects", "-C", root, ...args], {
    encoding: "utf8",
    env,
    maxBuffer: MAX_OUTPUT,
  });
  if (result.status !== 0) {
    throw new Error(
      `pre-push: git ${args[0] ?? "command"} failed; verify the repository and outgoing refs.`,
    );
  }
  return result.stdout;
}

function entries(root: string, args: readonly string[]): string[] {
  return git(root, args).split("\0").filter(Boolean);
}

function head(root: string): string {
  const sha = git(root, ["rev-parse", "--verify", "HEAD^{commit}"]).trim();
  if (!SHA.test(sha)) throw new Error("pre-push: cannot determine HEAD.");
  return sha;
}

interface PushRef {
  localRef: string;
  localSha: string;
  remoteRef: string;
  remoteSha: string;
}

function parseRef(sha: string, line: string): PushRef {
  const fields = line.trim().split(/\s+/u);
  const [localRef, localSha, remoteRef, remoteSha] = fields;
  if (
    fields.length !== REF_FIELDS ||
    !localRef ||
    !localSha ||
    !remoteRef?.startsWith("refs/") ||
    !remoteSha ||
    !SHA.test(localSha) ||
    !SHA.test(remoteSha) ||
    localSha.length !== sha.length ||
    remoteSha.length !== sha.length
  ) {
    throw new Error("pre-push: malformed Git ref input.");
  }
  return { localRef, localSha, remoteRef, remoteSha };
}

function isDeletion(ref: PushRef): boolean {
  const zero = ZERO.test(ref.localSha);
  const deleted = ref.localRef === "(delete)";
  if (zero && !deleted) throw new Error("pre-push: unexpected zero local SHA.");
  if (deleted && (!zero || ZERO.test(ref.remoteSha))) {
    throw new Error("pre-push: malformed deletion ref.");
  }
  return deleted;
}

function verifyRef(root: string, sha: string, line: string): boolean {
  const ref = parseRef(sha, line);
  git(root, ["check-ref-format", ref.remoteRef]);
  if (isDeletion(ref)) return false;
  const outgoing = git(root, ["rev-parse", "--verify", `${ref.localSha}^{commit}`]).trim();
  if (outgoing !== sha) {
    throw new Error(
      `pre-push: outgoing ${outgoing} differs from HEAD ${sha}; check out the outgoing commit.`,
    );
  }
  return true;
}

function executableMatches(mode: string, actual: number): boolean {
  // Windows lacks the POSIX executable bit; the index still records it.
  return process.platform === "win32" || ((actual & EXECUTABLE_BIT) !== 0) === (mode === "100755");
}

function actualBlob(file: string, mode: string): Buffer | undefined {
  const info = lstatSync(file);
  if (mode === "120000") {
    return info.isSymbolicLink() ? readlinkSync(file, { encoding: "buffer" }) : undefined;
  }
  if (!info.isFile()) return undefined;
  if (!executableMatches(mode, info.mode)) {
    return undefined;
  }
  return readFileSync(file);
}

function matchesBlob(root: string, entry: string): boolean {
  const [, mode, expected, relative] = BLOB.exec(entry) ?? [];
  if (!mode || !expected || !relative) throw new Error("pre-push: unsupported Git tree entry.");
  const file = path.join(root, relative);
  try {
    // A parent directory replaced by a symlink must never redirect the read.
    if (realpathSync(path.dirname(file)) !== path.dirname(file)) return false;
    const actual = actualBlob(file, mode);
    return (
      actual !== undefined &&
      createHash(expected.length === SHA1_LENGTH ? "sha1" : "sha256")
        .update(`blob ${String(actual.length)}\0`)
        .update(actual)
        .digest("hex") === expected
    );
  } catch {
    return false;
  }
}

function requireNone(paths: readonly string[], problem: string): void {
  if (paths.length > 0) {
    throw new Error(`pre-push: ${problem}: ${paths.join(", ")}.`);
  }
}

function checkFlags(root: string): void {
  requireNone(
    entries(root, ["for-each-ref", "--format=%(refname)%00", "refs/replace"])
      .map((item) => item.trim())
      .filter(Boolean),
    "replacement objects are not allowed",
  );
  const hidden = entries(root, ["ls-files", "-v", "-z"])
    .filter((entry) => /^[a-zS] /u.test(entry))
    .map((entry) => entry.slice(2));
  requireNone(hidden, "hidden index flags; clear assume-unchanged and skip-worktree");
}

function checkIndex(root: string, tree: readonly string[]): void {
  const expected = new Set(tree.map((entry) => entry.replace(" blob ", " ").replace("\t", " 0\t")));
  const index = new Set(entries(root, ["ls-files", "--stage", "-z"]));
  const different = [
    ...[...index].filter((entry) => !expected.has(entry)),
    ...[...expected].filter((entry) => !index.has(entry)),
  ].map((entry) => entry.slice(entry.indexOf("\t") + 1));
  requireNone(different, "index differs from the outgoing commit; commit or restore the changes");
}

function checkFiles(root: string, tree: readonly string[]): void {
  const untracked = entries(root, ["ls-files", "--others", "--exclude-standard", "-z"]);
  requireNone(untracked, "untracked files; commit or move them outside the checked tree");
  const changed = tree
    .filter((entry) => !matchesBlob(root, entry))
    .map((entry) => entry.slice(entry.indexOf("\t") + 1));
  requireNone(
    changed,
    "working files differ from the outgoing commit; commit or restore the changes",
  );
}

function checkEffectiveGit(root: string, activeEnvironment: NodeJS.ProcessEnv): void {
  const top = ["rev-parse", "--show-toplevel"];
  if (realpathSync(git(root, top, activeEnvironment).trim()) !== root) {
    throw new Error("pre-push: effective Git work tree is not the checkout root.");
  }
  for (const name of ["index", "objects"]) {
    const args = ["rev-parse", "--path-format=absolute", "--git-path", name];
    if (git(root, args, activeEnvironment) !== git(root, args)) {
      throw new Error(
        `pre-push: effective Git ${name} differs from the checkout; unset the override.`,
      );
    }
  }
}

export function verifyPushTree(
  root: string,
  input: string,
  activeEnvironment: NodeJS.ProcessEnv,
): string | null {
  const directory = realpathSync(root);
  checkEffectiveGit(directory, activeEnvironment);
  if (realpathSync(git(directory, ["rev-parse", "--show-toplevel"]).trim()) !== directory) {
    throw new Error("pre-push: run the guard from the checkout root.");
  }
  const sha = head(directory);
  const lines = input.replace(/\n$/u, "").split("\n");
  const updates = lines.map((line) => verifyRef(directory, sha, line));
  if (!updates.includes(true)) return null;
  checkFlags(directory);
  const tree = entries(directory, ["ls-tree", "-r", "-z", sha]);
  checkIndex(directory, tree);
  checkFiles(directory, tree);
  if (head(directory) !== sha) throw new Error("pre-push: HEAD changed during tree verification.");
  return sha;
}

if (import.meta.main) {
  try {
    const sha = verifyPushTree(process.cwd(), readFileSync(0, "utf8"), process.env);
    console.log(
      sha === null
        ? "pre-push: deletion-only refs; no commit is sent."
        : `pre-push: SHA ${sha}; index and working file content match.`,
    );
  } catch (error: unknown) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
