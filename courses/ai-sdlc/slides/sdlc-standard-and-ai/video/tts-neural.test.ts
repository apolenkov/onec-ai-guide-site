// Tests of the pure parts of tts-neural.ts: Gradio answer shapes, sentence splitting, ffmpeg arguments.
import assert from "node:assert/strict";
import test from "node:test";

import {
  combineArguments,
  endpointName,
  isGradioClient,
  predictionAudio,
  splitSentences,
} from "./tts-neural.ts";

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
  assert.equal(predictionAudio(Object.assign([], { data: ["a.wav"] })), undefined);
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

/** What ffmpeg opens for the arguments, by the number it gives each input: one entry per `-i`. */
function openedInputs(args: string[]): string[] {
  return args.flatMap((arg, index) => (arg === "-i" ? [args[index + 1] ?? ""] : []));
}

/** The inputs the concat graph reads, in the order of the graph, as the files and silences they number. */
function joinedOrder(files: string[]): string[] {
  const args = combineArguments(files, "out.wav", 24_000);
  const opened = openedInputs(args);
  const graph = args[args.indexOf("-filter_complex") + 1] ?? "";
  assert.match(graph, new RegExp(`concat=n=${String(opened.length)}:v=0:a=1\\[a\\]$`, "u"));
  return [...graph.matchAll(/\[(\d+):a\]/gu)].map((track) => opened[Number(track[1])] ?? "?");
}

test("склейка предложений: граф читает входы в порядке -i, тишина между предложениями", () => {
  const silence = "anullsrc=r=24000:cl=mono";
  assert.deepEqual(joinedOrder(["a.wav"]), ["a.wav"]);
  assert.deepEqual(joinedOrder(["a.wav", "b.wav"]), ["a.wav", silence, "b.wav"]);
  assert.deepEqual(joinedOrder(["a.wav", "b.wav", "c.wav"]), [
    "a.wav",
    silence,
    "b.wav",
    silence,
    "c.wav",
  ]);
  assert.deepEqual(openedInputs(combineArguments(["a.wav", "b.wav"], "out.wav", 24_000)), [
    "a.wav",
    silence,
    "b.wav",
  ]);
});
