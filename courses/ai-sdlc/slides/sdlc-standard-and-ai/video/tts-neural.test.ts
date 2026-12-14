// Tests of the pure parts of tts-neural.ts: Gradio answer shapes and sentence splitting.
import assert from "node:assert/strict";
import test from "node:test";

import { endpointName, isGradioClient, predictionAudio, splitSentences } from "./tts-neural.ts";

test("ответ Gradio: конечная точка голоса и файл звука", () => {
  assert.equal(
    endpointName({ named_endpoints: { "/run_voice_clone": {}, "/other": {} } }),
    "/run_voice_clone",
  );
  assert.throws(
    () => endpointName({ named_endpoints: { "/other": {} } }),
    /does not expose run_voice_clone/,
  );
  assert.throws(() => endpointName(undefined), /run_voice_clone/);
  assert.deepEqual(predictionAudio({ data: [{ path: "a.wav" }, "x"] }), {
    path: "a.wav",
  });
  assert.equal(predictionAudio({ data: "a.wav" }), undefined);
  assert.equal(predictionAudio(null), undefined);
});

test("клиент Gradio проверяется по методам, которые нужны озвучке", () => {
  const client = {
    view_api: () => Promise.resolve({}),
    predict: () => Promise.resolve({}),
    close: () => undefined,
  };
  assert.ok(isGradioClient(client));
  assert.ok(!isGradioClient({ ...client, close: "no" }));
  assert.ok(!isGradioClient(undefined));
});

test("строка озвучки делится по предложениям", () => {
  assert.deepEqual(splitSentences("Раз. Два!  Три? Четыре"), ["Раз.", "Два!", "Три?", "Четыре"]);
});
