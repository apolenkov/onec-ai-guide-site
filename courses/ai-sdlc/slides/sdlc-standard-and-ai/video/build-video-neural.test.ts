// Tests of scene length, voice tool arguments and the explicit TTS choice of build-video-neural.ts.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { pad, sceneLength, ttsChoice, voiceArguments } from "./build-video-neural.ts";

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
    join(import.meta.dirname, "../../../../../.cache/voice/female-ref.wav"),
    "voice/female-ref.txt",
  ]);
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
