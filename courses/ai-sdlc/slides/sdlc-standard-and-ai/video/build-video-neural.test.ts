// Tests of scene length, voice tool arguments, slide capture checks and the explicit TTS choice of build-video-neural.ts.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { captureSlide, pad, sceneLength, ttsChoice, voiceArguments } from "./build-video-neural.ts";

test("сцена видео: речь плюс 0,6 с, до целого кадра", () => {
  assert.equal(sceneLength(3), "3.60");
  assert.equal(sceneLength(3.01), "3.64");
  assert.equal(pad(7), "07");
});

test("озвучка: инструмент и голос по TTS", () => {
  const deepgram = voiceArguments("deepgram", "/w", {});
  assert.ok(deepgram);
  assert.ok(deepgram[0]?.endsWith("/tools/course/tts-deepgram.ts"));
  assert.deepEqual(deepgram.slice(1), ["/w/a", "/w/talk-spoken.txt", "flux-vladimir-ru"]);
  assert.deepEqual(voiceArguments("qwen", "/w", {}), [
    "tts-neural.ts",
    "/w/a",
    "/w/talk-spoken.txt",
    join(import.meta.dirname, "../../../../../.cache/voice/voice-ref.wav"),
    join(import.meta.dirname, "../../../../../.cache/voice/voice-ref.txt"),
  ]);
  assert.deepEqual(
    voiceArguments("qwen", "/w", {
      QWEN_VOICE_SAMPLE: "/s/a.wav",
      QWEN_VOICE_TEXT: "/s/a.txt",
    })?.slice(-2),
    ["/s/a.wav", "/s/a.txt"],
  );
  assert.equal(voiceArguments("other", "/w", {}), undefined);
});

test("озвучку выбирает только названный TTS: пустой, нет или неизвестный — не выбран", () => {
  assert.equal(ttsChoice("deepgram"), "deepgram");
  assert.equal(ttsChoice("qwen"), "qwen");
  assert.equal(ttsChoice(undefined), undefined);
  assert.equal(ttsChoice(""), undefined);
  assert.equal(ttsChoice("other"), undefined);
  assert.equal(ttsChoice("constructor"), undefined);
});

test("сборка без названного TTS выходит с 64 до любой работы", () => {
  const script = join(import.meta.dirname, "build-video-neural.ts");
  const scratch = mkdtempSync(join(tmpdir(), "video-tts-test-"));
  try {
    const runs = [{}, { TTS: "" }, { TTS: "other" }].map((extra) =>
      spawnSync(process.execPath, [script], {
        env: { PATH: process.env.PATH ?? "", TMPDIR: scratch, ...extra },
        encoding: "utf8",
      }),
    );
    assert.deepEqual(
      runs.map((run) => run.status),
      [64, 64, 64],
    );
    runs.forEach((run) => {
      assert.match(run.stderr, /TTS must be set/);
    });
    assert.deepEqual(readdirSync(scratch), []);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

function chromeWriting(base: string, name: string, content: Buffer): string {
  const source = join(base, `${name}.png`);
  const chrome = join(base, `${name}.sh`);
  writeFileSync(source, content);
  writeFileSync(
    chrome,
    '#!/bin/sh\nfor a in "$@"; do case "$a" in --screenshot=*) cat ' +
      JSON.stringify(source) +
      ` > "\${a#--screenshot=}";; esac; done\n`,
    { mode: 0o755 },
  );
  return chrome;
}

test("captureSlide checks PNG signature and non-zero size before replacing the old slide", (t) => {
  const base = mkdtempSync(join(tmpdir(), "video-capture-"));
  t.after(() => {
    rmSync(base, { recursive: true, force: true });
  });
  const workDir = join(base, "work");
  mkdirSync(workDir);
  const target = join(base, "slide-01.png");
  writeFileSync(target, "old-slide");
  for (const [name, content] of [
    ["empty", Buffer.alloc(0)],
    ["bad", Buffer.from("not-a-png")],
  ] as const) {
    const chrome = chromeWriting(base, name, content);
    assert.throws(() => {
      captureSlide({ chrome, workDir, target, url: "about:blank" });
    }, /Chrome did not write a PNG: slide-01\.png/u);
    assert.equal(readFileSync(target, "utf8"), "old-slide");
  }
  const valid = Buffer.from("89504e470d0a1a0a", "hex");
  const chrome = chromeWriting(base, "valid", valid);
  captureSlide({ chrome, workDir, target, url: "about:blank" });
  assert.equal(readFileSync(target).equals(valid), true);
});
