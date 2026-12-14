// Tests of scene length and voice tool arguments of build-video-neural.ts.
import assert from "node:assert/strict";
import test from "node:test";

import { pad, sceneLength, voiceArguments } from "./build-video-neural.ts";

test("сцена видео: речь плюс 0,6 с, до целого кадра", () => {
  assert.equal(sceneLength(3), "3.60");
  assert.equal(sceneLength(3.01), "3.64");
  assert.equal(pad(7), "07");
});

test("озвучка: инструмент и голос по TTS", () => {
  const deepgram = voiceArguments("deepgram", "/w", {});
  assert.ok(deepgram);
  assert.ok(deepgram[0]?.endsWith("/tools/tts-deepgram.ts"));
  assert.deepEqual(deepgram.slice(1), ["/w/a", "talk-spoken.txt", "flux-vladimir-ru"]);
  assert.equal(voiceArguments("elevenlabs", "/w", { VOICE_ID: "v1" })?.[3], "v1");
  assert.deepEqual(voiceArguments("qwen", "/w", {}), [
    "tts-neural.ts",
    "/w/a",
    "talk-spoken.txt",
    "voice/female-ref.wav",
    "voice/female-ref.txt",
  ]);
  assert.equal(voiceArguments("other", "/w", {}), undefined);
});
