/**
 * Tests of the TTS scripts: the shared helpers (cache key JSON, arguments, request failures) and,
 * with fake curl, security and ffmpeg programs first in PATH, both scripts from the first request
 * to the last wav, without the network, a key or an audio tool.
 */
import assert from "node:assert/strict";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  cacheFile,
  countCharacters,
  httpError,
  httpFailureOf,
  lineLabel,
  nonEmpty,
  pending,
  pythonJson,
  readLines,
  requestFailure,
  splitArgs,
  ttsChoice,
  USAGE,
} from "./tts.ts";
import { cacheKey as deepgramKey, parseArgs as deepgramArgs, summary } from "./tts-deepgram.ts";

const tools = dirname(fileURLToPath(import.meta.url));

/**
 * Every fake curl drains its stdin first: `post` writes the request body through the stdin pipe
 * (`--data-binary @-`), and a fake that exits without reading can close the pipe before Node
 * finishes writing, turning a successful curl into a spawnSync EPIPE.
 */
/** A curl that stores `content` as the answer and prints `status` as the HTTP code. */
function curlAnswering(content: string, status: string): string {
  return `#!/bin/sh
cat >/dev/null
out=""
while [ "$#" -gt 0 ]; do
  if [ "$1" = "-o" ]; then out="$2"; shift 2; else shift; fi
done
printf '${content}' > "$out"
printf '${status}'
`;
}

/** A curl that cannot reach the server: curl's own message on stderr and exit code 7. */
const CURL_UNREACHABLE = `#!/bin/sh
cat >/dev/null
printf 'curl: (7) failed to connect\\n' >&2
exit 7
`;

/** A curl that answers the first call and cannot reach the server on every later one. */
const CURL_STOPS_AFTER_FIRST = `#!/bin/sh
cat >/dev/null
count=$(cat "$CURL_COUNT" 2>/dev/null || echo 0)
echo $((count + 1)) > "$CURL_COUNT"
if [ "$count" -ge 1 ]; then
  printf 'curl: (7) failed to connect\\n' >&2
  exit 7
fi
out=""
while [ "$#" -gt 0 ]; do
  if [ "$1" = "-o" ]; then out="$2"; shift 2; else shift; fi
done
printf 'fake-mp3-data' > "$out"
printf '200'
`;

/** A curl that writes its arguments to $CURL_ARGV and a copy of its config file to $CURL_CONFIG. */
const CURL_RECORDING = `#!/bin/sh
cat >/dev/null
out=""
: > "$CURL_ARGV"
while [ "$#" -gt 0 ]; do
  printf '%s\\n' "$1" >> "$CURL_ARGV"
  if [ "$1" = "-o" ]; then out="$2"; shift 2
  elif [ "$1" = "--config" ]; then cp -p "$2" "$CURL_CONFIG"; shift 2
  else shift; fi
done
printf 'fake-mp3-data' > "$out"
printf '200'
`;

const SHIMS: Record<string, string> = {
  curl: curlAnswering("fake-mp3-data", "200"),
  security: `#!/bin/sh
printf 'test-key'
`,
  ffmpeg: `#!/bin/sh
for last in "$@"; do :; done
printf 'fake-wav' > "$last"
`,
};

/** A fresh folder for one test; it is removed when `body` ends, even by a failed assertion. */
function inFolder(body: (directory: string) => void): void {
  const directory = mkdtempSync(join(tmpdir(), "tts-test-"));
  try {
    body(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function installProgram(bin: string, name: string, body: string): void {
  mkdirSync(bin, { recursive: true });
  const path = join(bin, name);
  writeFileSync(path, body, { mode: 0o755 });
  chmodSync(path, 0o755);
}

/** The fake curl, security and ffmpeg of a successful run. */
function shims(bin: string): void {
  Object.entries(SHIMS).forEach(([name, body]) => {
    installProgram(bin, name, body);
  });
}

function pathWith(bin: string): string {
  return `${bin}:${process.env.PATH ?? ""}`;
}

function spoken(directory: string): string {
  const path = join(directory, "spoken.txt");
  writeFileSync(path, "Первая строка\n\n  Вторая строка  \n");
  return path;
}

function run(
  script: string,
  args: string[],
  env: Record<string, string>,
): SpawnSyncReturns<string> {
  return spawnSync(process.execPath, [join(tools, script), ...args], {
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
}

/** Run the Deepgram script on the spoken text of `directory`, writing into its `out` folder. */
function runDeepgram(directory: string, env: Record<string, string>): SpawnSyncReturns<string> {
  return run("tts-deepgram.ts", [join(directory, "out"), spoken(directory)], env);
}

/** The environment of a Deepgram run in `directory` with the programs of `bin` first in PATH. */
function deepgramEnv(
  directory: string,
  extra: Record<string, string> = {},
): Record<string, string> {
  return {
    TTS_CACHE: join(directory, "cache"),
    DEEPGRAM_PROXY: "",
    PATH: pathWith(join(directory, "bin")),
    ...extra,
  };
}

function mp3Files(folder: string): string[] {
  return readdirSync(folder).filter((name) => name.endsWith(".mp3"));
}

test("pythonJson writes the cache key as json.dumps with ensure_ascii=False", () => {
  assert.equal(pythonJson(["a", "b"]), '["a", "b"]');
  assert.equal(pythonJson({ b: true, a: 0.55 }), '{"a": 0.55, "b": true}');
  assert.equal(pythonJson(["x", "у"]), '["x", "у"]');
  const key = cacheFile("/cache", [
    "flux-vladimir-ru",
    "encoding=mp3&mip_opt_out=true",
    "Привет, мир",
  ]);
  assert.equal(key, "/cache/9638d8db48466fdc9853dc7af96e7b89a3324e221decf52d94060faf45c766f7.mp3");
});

test("ttsChoice picks only a TTS named in the map or set; usage is 64", () => {
  const known = new Set(["deepgram", "qwen"]);
  assert.equal(ttsChoice("deepgram", known), "deepgram");
  assert.equal(ttsChoice("constructor", known), undefined);
  assert.equal(ttsChoice("", known), undefined);
  assert.equal(ttsChoice(undefined, known), undefined);
  assert.equal(ttsChoice("deepgram", new Map([["deepgram", true]])), "deepgram");
  assert.equal(USAGE, 64);
});

test("readLines trims and drops empty lines", () => {
  inFolder((directory) => {
    assert.deepEqual(readLines(spoken(directory)), ["Первая строка", "Вторая строка"]);
  });
});

test("deepgram dry-run counts lines and characters without the network", () => {
  inFolder((directory) => {
    const result = run(
      "tts-deepgram.ts",
      [join(directory, "out"), spoken(directory), "--dry-run"],
      { TTS_CACHE: join(directory, "cache") },
    );
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /^2 lines; 2 to synthesize, 26 characters, about \$0\.00$/m);
    assert.ok(!existsSync(join(directory, "out")), "dry run must not write audio");
  });
});

test("deepgram caches answers and turns every line into a wav", () => {
  inFolder((directory) => {
    shims(join(directory, "bin"));
    const env = deepgramEnv(directory);
    const first = runDeepgram(directory, env);
    assert.equal(first.status, 0, first.stderr);
    assert.match(first.stdout, /^01 synthesized, 13 characters$/m);
    assert.equal(mp3Files(join(directory, "cache")).length, 2);
    assert.deepEqual(readdirSync(join(directory, "out")).toSorted(), ["01.wav", "02.wav"]);
    assert.equal(readFileSync(join(directory, "out", "01.wav"), "utf8"), "fake-wav");

    const second = runDeepgram(directory, env);
    assert.equal(second.status, 0, second.stderr);
    assert.match(second.stdout, /^2 lines; 0 to synthesize, 0 characters/m);
  });
});

/** The key is in the config copy, in neither the arguments nor the open permissions. */
function assertKeyOnlyInConfig(argvFile: string, configFile: string): void {
  const argv = readFileSync(argvFile, "utf8");
  assert.doesNotMatch(argv, /test-key/);
  assert.doesNotMatch(argv, /Authorization/i);
  assert.match(argv, /^--noproxy$/m);
  assert.match(argv, /^\*$/m);

  const config = readFileSync(configFile, "utf8");
  assert.match(config, /^header = "Authorization: Token test-key"$/m);
  assert.equal(statSync(configFile).mode & 0o777, 0o600);
}

test("the key travels in a private curl config and never appears in argv", () => {
  inFolder((directory) => {
    const bin = join(directory, "bin");
    shims(bin);
    installProgram(bin, "curl", CURL_RECORDING);
    const argvFile = join(directory, "argv");
    const configFile = join(directory, "curl.conf");
    const result = runDeepgram(
      directory,
      deepgramEnv(directory, { CURL_ARGV: argvFile, CURL_CONFIG: configFile }),
    );
    assert.equal(result.status, 0, result.stderr);
    assertKeyOnlyInConfig(argvFile, configFile);
  });
});

test("the deepgram script prints usage when arguments are missing", () => {
  const result = run("tts-deepgram.ts", [], {});
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Usage:/);
});

test("a failed request is reported as unreachable, not as an HTTP answer", () => {
  inFolder((directory) => {
    const bin = join(directory, "bin");
    shims(bin);
    installProgram(bin, "curl", CURL_UNREACHABLE);
    const result = runDeepgram(directory, deepgramEnv(directory));
    assert.equal(result.status, 1);
    assert.match(result.stderr, /^line 01: cannot reach Deepgram: curl: \(7\) failed to connect$/m);
  });
});

/** A curl that exits before reading stdin: Node's write gets EPIPE, curl's stderr is the reason. */
const CURL_UNREACHABLE_EARLY = `#!/bin/sh
printf 'curl: (7) failed to connect\\n' >&2
exit 7
`;

test("a curl that closes stdin before reading the body still reports its own error, not EPIPE", () => {
  inFolder((directory) => {
    const bin = join(directory, "bin");
    shims(bin);
    installProgram(bin, "curl", CURL_UNREACHABLE_EARLY);
    const longLine = join(directory, "long.txt");
    writeFileSync(longLine, `${"x".repeat(1024 * 1024)}\n`);
    const result = run(
      "tts-deepgram.ts",
      [join(directory, "out"), longLine],
      deepgramEnv(directory),
    );
    assert.equal(result.status, 1);
    assert.match(result.stderr, /^line 01: cannot reach Deepgram: curl: \(7\) failed to connect$/m);
  });
});

test("the first failed line stops the run and keeps what the earlier lines paid for", () => {
  inFolder((directory) => {
    const bin = join(directory, "bin");
    shims(bin);
    installProgram(bin, "curl", CURL_STOPS_AFTER_FIRST);
    const result = runDeepgram(
      directory,
      deepgramEnv(directory, { CURL_COUNT: join(directory, "n") }),
    );
    assert.equal(result.status, 1);
    assert.match(result.stdout, /^01 synthesized, 13 characters$/m);
    assert.doesNotMatch(result.stdout, /^02 synthesized/m);
    assert.match(result.stderr, /^line 02: cannot reach Deepgram: curl: \(7\) failed to connect$/m);
    assert.equal(mp3Files(join(directory, "cache")).length, 1);
    assert.ok(!existsSync(join(directory, "out")), "a stopped run must not write audio");
  });
});

test("deepgram tells an empty balance and an empty answer apart from a lost connection", () => {
  inFolder((directory) => {
    const bin = join(directory, "bin");
    shims(bin);
    installProgram(bin, "curl", curlAnswering("no money", "402"));
    const poor = runDeepgram(directory, deepgramEnv(directory));
    assert.equal(poor.status, 1);
    assert.match(poor.stderr, /^line 01: Deepgram answered 402, the balance is empty: stop$/m);
    installProgram(bin, "curl", curlAnswering("", "200"));
    const empty = runDeepgram(directory, deepgramEnv(directory));
    assert.equal(empty.status, 1);
    assert.match(empty.stderr, /^line 01: Deepgram sent an empty answer$/m);
  });
});

test("an empty TTS_CACHE falls back to the default folder in the home directory", () => {
  const scripts: [string, string[], string][] = [["tts-deepgram.ts", [], "tts-deepgram"]];
  scripts.forEach(([script, extra, cacheName]) => {
    inFolder((directory) => {
      shims(join(directory, "bin"));
      const home = join(directory, "home");
      const env = deepgramEnv(directory, { HOME: home, TTS_CACHE: "" });
      const result = run(script, [join(directory, "out"), spoken(directory), ...extra], env);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(mp3Files(join(home, ".cache", cacheName)).length, 2);
    });
  });
});

test("splitArgs separates the dry-run flag from the values", () => {
  assert.deepEqual(splitArgs(["out", "a.txt"]), {
    positional: ["out", "a.txt"],
    dryRun: false,
  });
  assert.deepEqual(splitArgs(["out", "--dry-run", "a.txt"]), {
    positional: ["out", "a.txt"],
    dryRun: true,
  });
});

test("line numbers are two digits, from one", () => {
  assert.equal(lineLabel(1), "01");
  assert.equal(lineLabel(12), "12");
  assert.equal(lineLabel(103), "103");
});

test("deepgram takes two or three values, the voice has a default", () => {
  assert.deepEqual(deepgramArgs(["out", "a.txt"]), {
    out: "out",
    spoken: "a.txt",
    voice: "flux-vladimir-ru",
    dryRun: false,
  });
  assert.deepEqual(deepgramArgs(["out", "a.txt", "voice-1", "--dry-run"]), {
    out: "out",
    spoken: "a.txt",
    voice: "voice-1",
    dryRun: true,
  });
  assert.equal(deepgramArgs([]), undefined);
  assert.equal(deepgramArgs(["out"]), undefined);
  assert.equal(deepgramArgs(["out", "a.txt", "voice", "extra"]), undefined);
});

test("the cache keys keep their parameters: a change would pay every line again", () => {
  assert.deepEqual(deepgramKey("v", "text"), ["v", "encoding=mp3&mip_opt_out=true", "text"]);
});

test("the deepgram summary prices the characters", () => {
  assert.equal(summary(2, 1, 2000), "2 lines; 1 to synthesize, 2000 characters, about $0.09");
});

test("request failures name the service and the line", () => {
  assert.equal(
    requestFailure({ service: "Deepgram", line: 3, error: httpError(401, "bad key") }),
    "line 03: Deepgram answered 401: bad key",
  );
  assert.equal(
    requestFailure({
      service: "Deepgram",
      line: 7,
      error: httpError(402, "no money"),
      hint: (status) => (status === 402 ? ", the balance is empty: stop" : undefined),
    }),
    "line 07: Deepgram answered 402, the balance is empty: stop",
  );
  assert.equal(
    requestFailure({ service: "Deepgram", line: 7, error: httpError(500, "x".repeat(400)) }),
    `line 07: Deepgram answered 500: ${"x".repeat(300)}`,
  );
  assert.equal(
    requestFailure({ service: "Deepgram", line: 1, error: new Error("curl: (7) refused") }),
    "line 01: cannot reach Deepgram: curl: (7) refused",
  );
});

test("only an httpError carries a status and a body", () => {
  assert.deepEqual(httpFailureOf(httpError(404, "gone")), { status: 404, body: "gone" });
  assert.equal(httpError(404, "gone").message, "HTTP 404");
  assert.equal(httpFailureOf(new Error("HTTP 404")), undefined);
  assert.equal(httpFailureOf("HTTP 404"), undefined);
  assert.equal(
    requestFailure({ service: "Deepgram", line: 2, error: "plain text" }),
    "line 02: cannot reach Deepgram: plain text",
  );
});

test("an empty value counts as missing", () => {
  assert.equal(nonEmpty(""), undefined);
  assert.equal(nonEmpty(undefined), undefined);
  assert.equal(nonEmpty("x"), "x");
});

test("pending keeps the lines without a cache file or with an empty one", () => {
  inFolder((directory) => {
    const files = ["a", "b", "c"].map((name) => join(directory, name));
    writeFileSync(files[0] ?? "", "answer");
    writeFileSync(files[1] ?? "", "");
    const todo = pending(["one", "two", "three"], (text) =>
      join(directory, { one: "a", two: "b", three: "c" }[text] ?? ""),
    );
    assert.deepEqual(
      todo.map((item) => [item.line, item.text]),
      [
        [2, "two"],
        [3, "three"],
      ],
    );
    assert.equal(countCharacters(todo), 8);
  });
});
