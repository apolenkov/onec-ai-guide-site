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
import { sampleRate } from "./tts-neural/audio.ts";
import { outputWav } from "./tts-neural/gradio.ts";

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

/** A minimal RIFF/WAVE header with the given sample rate. */
function wavHeader(rate: number): Buffer {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0, "ascii");
  header.write("WAVE", 8, "ascii");
  header.writeUInt32LE(rate, 24);
  return header;
}

test("частота wav читается из заголовка, а битый файл и странная частота отклоняются", () => {
  assert.equal(sampleRate(wavHeader(24_000)), 24_000);
  assert.equal(sampleRate(wavHeader(48_000)), 48_000);
  assert.throws(() => sampleRate(Buffer.from("not a wav")), /invalid WAV/u);
  assert.throws(() => sampleRate(wavHeader(1000)), /invalid sample rate: 1000/u);
  assert.throws(() => sampleRate(wavHeader(200_000)), /invalid sample rate: 200000/u);
});

test("звук из data URL читается без сети, а чужой адрес и пустой ответ отклоняются", async () => {
  const audio = Buffer.from("synthetic wav");
  assert.deepEqual(
    await outputWav(
      { data: `data:audio/wav;base64,${audio.toString("base64")}` },
      "http://127.0.0.1:7860",
    ),
    audio,
  );
  await assert.rejects(outputWav(null, "http://127.0.0.1:7860"), /no audio file/u);
  await assert.rejects(
    outputWav({ data: {} }, "http://127.0.0.1:7860"),
    /unsupported audio result/u,
  );
  await assert.rejects(
    outputWav({ url: "https://example.test/a.wav" }, "http://127.0.0.1:7860"),
    /non-local audio URL/u,
  );
  await assert.rejects(
    outputWav({ url: "http://127.0.0.1:9999/a.wav" }, "http://127.0.0.1:7860"),
    /non-local audio URL/u,
  );
});
