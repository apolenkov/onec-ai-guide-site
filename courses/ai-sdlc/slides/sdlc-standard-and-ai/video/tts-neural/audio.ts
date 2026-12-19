/** The audio side of tts-neural.ts: the sample rate of a wav, the sentences of a line and their joining with ffmpeg. */
import { spawnSync } from "node:child_process";

const WAV_LAYOUT = {
  RIFF_MAGIC_END: 4,
  WAVE_MAGIC_START: 8,
  WAVE_MAGIC_END: 12,
  SAMPLE_RATE_OFFSET: 24,
};
const MIN_SAMPLE_RATE = 8000;
const MAX_SAMPLE_RATE = 192000;

export function sampleRate(wav: Buffer): number {
  if (
    wav.toString("ascii", 0, WAV_LAYOUT.RIFF_MAGIC_END) !== "RIFF" ||
    wav.toString("ascii", WAV_LAYOUT.WAVE_MAGIC_START, WAV_LAYOUT.WAVE_MAGIC_END) !== "WAVE"
  ) {
    throw new Error("Qwen TTS returned an invalid WAV file");
  }
  const rate = wav.readUInt32LE(WAV_LAYOUT.SAMPLE_RATE_OFFSET);
  if (rate < MIN_SAMPLE_RATE || rate > MAX_SAMPLE_RATE)
    throw new Error(`Qwen TTS returned an invalid sample rate: ${String(rate)}`);
  return rate;
}

/** The ffmpeg arguments that join the files into one wav, with 0.3 s of silence inputs between them. */
export function combineArguments(files: string[], target: string, rate: number): string[] {
  // ffmpeg numbers the inputs in the order of -i, and the graph names them by that number, so both
  // come from one list: the n-th entry is input n.
  const sources = files.flatMap((file, index) => [
    ["-i", file],
    ...(index < files.length - 1
      ? [["-f", "lavfi", "-t", "0.3", "-i", `anullsrc=r=${String(rate)}:cl=mono`]]
      : []),
  ]);
  const inputs = sources.flat();
  const tracks = sources.map((_source, position) => `[${String(position)}:a]`);
  const concat = `${tracks.join("")}concat=n=${String(tracks.length)}:v=0:a=1[a]`;
  return [
    "-nostdin",
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    ...inputs,
    "-filter_complex",
    concat,
    "-map",
    "[a]",
    "-c:a",
    "pcm_s16le",
    target,
  ];
}

export function combineSegments(files: string[], target: string, rate: number): void {
  const result = spawnSync("ffmpeg", combineArguments(files, target, rate), { encoding: "utf8" });
  if (result.error)
    throw new Error(`Could not run ffmpeg to combine Qwen segments: ${result.error.message}`);
  if (result.status !== 0)
    throw new Error(`ffmpeg could not combine Qwen segments: ${result.stderr.trim()}`);
}

export function splitSentences(line: string): string[] {
  return line
    .split(/(?<=[.!?])\s+/u)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}
