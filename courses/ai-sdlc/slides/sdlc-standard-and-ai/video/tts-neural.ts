/** One wav per spoken line through the official local Qwen3-TTS Gradio demo. */
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";

import { inSequence } from "../../sequence.ts";
import { combineSegments, sampleRate, splitSentences } from "./tts-neural/audio.ts";
import { type QwenBackend, startQwenBackend, stopQwenBackend } from "./tts-neural/backend.ts";
import {
  endpointName,
  type GradioModule,
  gradioModule,
  outputWav,
  predictionAudio,
} from "./tts-neural/gradio.ts";

export { combineArguments, combineSegments, splitSentences } from "./tts-neural/audio.ts";
export type { QwenBackend } from "./tts-neural/backend.ts";
export {
  backendEnvironment,
  qwenArguments,
  startQwenBackend,
  stopQwenBackend,
} from "./tts-neural/backend.ts";
export type { GradioClient } from "./tts-neural/gradio.ts";
export { endpointName, isGradioClient, predictionAudio } from "./tts-neural/gradio.ts";
export { resolveModelCheckpoint } from "./tts-neural-model.ts";

function readLines(file: string): string[] {
  return readFileSync(file, "utf8")
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean);
}

function usage(): never {
  console.error("Usage: npm run tts:onec -- OUTDIR SPOKEN.txt REF.wav REF.txt [--dry-run]");
  process.exit(1);
}

/** What the arguments of the command line name. */
interface Job {
  out: string;
  spoken: string;
  referenceWav: string;
  referenceTextPath: string;
}

/** Reads `OUTDIR SPOKEN.txt REF.wav REF.txt [--dry-run]`; prints the usage and stops when they do not fit. */
function parseJob(args: string[]): { dryRun: boolean; job: Job } {
  const positional = args.filter((argument) => argument !== "--dry-run");
  const [out, spoken, referenceWav, referenceTextPath, ...extra] = positional;
  if (
    out === undefined ||
    spoken === undefined ||
    referenceWav === undefined ||
    referenceTextPath === undefined ||
    extra.length > 0
  )
    usage();
  return {
    dryRun: args.includes("--dry-run"),
    job: { out, spoken, referenceWav, referenceTextPath },
  };
}

/** What a line needs to be spoken: the running server, its endpoint, the voice sample and the target folder. */
interface Synthesis {
  backend: QwenBackend;
  endpoint: string;
  handleFile: GradioModule["handle_file"];
  referenceWav: string;
  referenceText: string;
  output: string;
}

/** One sentence as wav bytes, in the voice of the sample. */
async function speak(synthesis: Synthesis, sentence: string): Promise<Buffer> {
  const { backend, endpoint, handleFile, referenceWav, referenceText } = synthesis;
  const prediction = await backend.client.predict(endpoint, [
    handleFile(resolve(referenceWav)),
    referenceText,
    false,
    sentence,
    "Russian",
  ]);
  return outputWav(predictionAudio(prediction), backend.url);
}

/** Where the sentences of line number `index` are written, one wav each. */
interface Segments {
  index: number;
  sentences: string[];
  directory: string;
}

/** Speaks the sentences one after another and writes each as segment-NN.wav; returns the files. */
async function writeSegments(synthesis: Synthesis, segments: Segments): Promise<string[]> {
  const { index, sentences, directory } = segments;
  return inSequence(sentences, async (sentence, segment) => {
    const wav = await speak(synthesis, sentence);
    if (wav.length < 44)
      throw new Error(
        `Qwen TTS returned a short WAV for line ${String(index + 1)}, segment ${String(segment + 1)}`,
      );
    const segmentFile = join(directory, `segment-${String(segment + 1).padStart(2, "0")}.wav`);
    writeFileSync(segmentFile, wav);
    return segmentFile;
  });
}

/** Speaks one line sentence by sentence and writes NN.wav, joined from the sentences, to the target folder. */
async function synthesizeLine(synthesis: Synthesis, line: string, index: number): Promise<void> {
  const sentences = splitSentences(line);
  const directory = await mkdtemp(join(tmpdir(), "qwen-line-"));
  try {
    const segmentFiles = await writeSegments(synthesis, { index, sentences, directory });
    const name = `${String(index + 1).padStart(2, "0")}.wav`;
    const temporaryFile = join(directory, basename(name));
    const [firstSegment] = segmentFiles;
    if (!firstSegment) throw new Error(`Qwen TTS got no sentences for line ${String(index + 1)}`);
    combineSegments(segmentFiles, temporaryFile, sampleRate(readFileSync(firstSegment)));
    renameSync(temporaryFile, join(synthesis.output, name));
    console.log(
      `${name} generated (${String(sentences.length)} sentence${sentences.length === 1 ? "" : "s"})`,
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

async function main(args: string[]): Promise<void> {
  const { dryRun, job } = parseJob(args);
  const lines = readLines(job.spoken);
  console.log(`${String(lines.length)} lines; local Qwen voice-clone backend`);
  if (dryRun || lines.length === 0) return;

  const referenceText = readFileSync(job.referenceTextPath, "utf8").trim();
  const output = resolve(job.out);
  mkdirSync(output, { recursive: true });
  const backend = await startQwenBackend();
  try {
    const endpoint = endpointName(await backend.client.view_api());
    const { handle_file: handleFile } = gradioModule();
    const synthesis = {
      backend,
      endpoint,
      handleFile,
      referenceWav: job.referenceWav,
      referenceText,
      output,
    };
    await inSequence(lines, (line, index) => synthesizeLine(synthesis, line, index));
  } finally {
    await stopQwenBackend(backend);
  }
}

/** Runs `main`; the exit code is 0 when it finished and 1 when it failed, after the message of the failure. */
async function exitCode(args: string[]): Promise<number> {
  try {
    await main(args);
    return 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
}

if (import.meta.main) {
  const code = await exitCode(process.argv.slice(2));
  process.stdout.write("", () => process.exit(code));
}
