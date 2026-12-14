#!/usr/bin/env node
// Builds talk-1c.mp4 from the slides of ../index.html (filled from data/) and talk-spoken.txt.
// Voice, TTS=deepgram (default): talk-spoken.txt goes to Deepgram Flux (tools/tts-deepgram.ts, voice VOICE,
// default flux-vladimir-ru; key from the macOS keychain, requests carry mip_opt_out=true). Answers are cached,
// so unchanged lines cost nothing; from the workspace root
// `node tools/tts-deepgram.ts x courses/ai-sdlc/slides/sdlc-standard-and-ai/video/talk-spoken.txt --dry-run`
// A changed talk text goes to Deepgram or ElevenLabs only after a new yes from the owner.
// SLIDES_DIR=<folder with slide-01.png ... slide-15.png, relative to this video folder> takes ready slides (courses/ai-sdlc/slides/build.ts or the release)
// instead of rendering them here.
// TTS=elevenlabs uses tools/tts-elevenlabs.ts, voice VOICE_ID, default Alan. The account has no
// paid plan, so that audio is not licensed for work videos.
// TTS=qwen runs the official local Qwen3-TTS Gradio demo via tts-neural.ts.
// Its CLI/weights are installed in the local ~/.local/share/tts-qwen3 environment;
// no model is downloaded unless TTS_ONLINE=1 is explicitly set.
// Spoken text: talk-spoken.txt, one line per slide, numbers and abbreviations written the way they sound.
// Keep it in step with the "> " lines of talk.md.
// The qwen voice sample female-ref.wav is not in Git: the first qwen run downloads it from the release.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { writePrintPage } from "../../build.ts";

/** The video folder; tools run here, so the relative paths below are the ones they always got. */
const HERE = import.meta.dirname;
const DECK = join(HERE, "..");
const TOOLS = join(HERE, "../../../../../tools");
const N = 15;
const OUT = "talk-1c.mp4";
const SPOKEN = "talk-spoken.txt";
const sample = "voice/female-ref.wav";
const sampleSha256 =
  "267462a15958d83e5b6619fac120e596ae53a70db3636275a6d04213a3fd8bc2";
const DEFAULT_CHROME =
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

export const pad = (n: number): string => String(n).padStart(2, "0");

/** Scene length: speech plus 0.6 s, rounded up to whole frames at 25 fps. */
export function sceneLength(speechSeconds: number): string {
  return (Math.ceil((speechSeconds + 0.6) * 25) / 25).toFixed(2);
}

/** Arguments of the voice tool for `TTS`; undefined for an unknown voice. */
export function voiceArguments(
  tts: string,
  workDir: string,
  env: Readonly<Record<string, string | undefined>>,
): string[] | undefined {
  const voices: Record<string, () => string[]> = {
    deepgram: () => [
      TOOLS + "/tts-deepgram.ts",
      `${workDir}/a`,
      SPOKEN,
      env.VOICE || "flux-vladimir-ru",
    ],
    elevenlabs: () => [
      TOOLS + "/tts-elevenlabs.ts",
      `${workDir}/a`,
      SPOKEN,
      env.VOICE_ID || "zWSsRd3J6WyZFl12aGMB",
    ],
    qwen: () => [
      "tts-neural.ts",
      `${workDir}/a`,
      SPOKEN,
      sample,
      "voice/female-ref.txt",
    ],
  };
  return voices[tts]?.();
}

const run = (command: string, args: string[]): void => {
  execFileSync(command, args, { cwd: HERE, stdio: "inherit" });
};
const output = (command: string, args: string[]): string =>
  execFileSync(command, args, { cwd: HERE, encoding: "utf8" });
const lines = (file: string): string[] =>
  readFileSync(join(HERE, file), "utf8").split("\n").filter(Boolean);
const fail = (message: string): never => {
  console.error(message);
  process.exit(1);
};
const duration = (file: string): number =>
  Number(
    output("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "csv=p=0",
      file,
    ]).trim(),
  );

function main(): void {
  process.env.LC_ALL = "en_US.UTF-8";
  const W = `${process.env.TMPDIR || tmpdir()}/1c-neural-build.${process.pid}`;
  const tts: string = process.env.TTS || "deepgram";
  mkdirSync(W, { recursive: true });
  if (lines(SPOKEN).length !== N) fail(`need ${N} spoken lines`);
  // slides are rendered from the deck itself (headless Chrome, own temporary profile). The deck fades a slide in
  // over .35 s; reduced motion switches the fade off (deck.css), so a capture never lands mid fade-in (slide 2
  // came out dark once). The longer virtual-time budget is a second margin for fonts and layout.
  const chrome: string = process.env.CHROME || DEFAULT_CHROME;
  mkdirSync(`${W}/slides`, { recursive: true });
  // The numbers of the deck are marks ({{file.key}}) filled from data/: the capture opens the filled copy.
  const ready = process.env.SLIDES_DIR && resolve(HERE, process.env.SLIDES_DIR);
  const printPage = ready ? undefined : writePrintPage(DECK);
  try {
    for (let i = 1; i <= N; i++) {
      const slide = `${W}/slides/slide-${pad(i)}.png`;
      if (ready) {
        copyFileSync(`${ready}/slide-${pad(i)}.png`, slide);
        continue;
      }
      execFileSync(
        chrome,
        [
          "--headless=new",
          "--disable-gpu",
          "--hide-scrollbars",
          "--force-prefers-reduced-motion",
          `--user-data-dir=${W}/chrome`,
          "--window-size=1600,900",
          "--virtual-time-budget=10000",
          `--screenshot=${slide}`,
          `file://${printPage}#${i}`,
        ],
        { cwd: HERE, stdio: "ignore" },
      );
    }
  } finally {
    if (printPage) unlinkSync(printPage);
  }
  const voice =
    voiceArguments(tts, W, process.env) ??
    fail("TTS must be deepgram, elevenlabs or qwen");
  if (tts === "qwen") {
    const samplePath = join(HERE, sample);
    if (!existsSync(samplePath)) {
      run("gh", [
        "release",
        "download",
        "voice-sample",
        "-R",
        "apolenkov/onec-ai-guide-site",
        "-p",
        "female-ref.wav",
        "-O",
        sample,
      ]);
    }
    if (
      createHash("sha256").update(readFileSync(samplePath)).digest("hex") !==
      sampleSha256
    )
      fail(`sha256 mismatch: ${sample}`);
  }
  run(process.execPath, voice);
  writeFileSync(`${W}/list.txt`, "");
  for (let i = 1; i <= N; i++) {
    const n = pad(i);
    // scene length: speech plus 0.6 s, rounded up to whole frames, so picture and sound of a scene are equally long.
    // The sound stays PCM until the scenes are joined: AAC per scene leaves extra samples at every joint.
    const len = sceneLength(duration(`${W}/a/${n}.wav`));
    run("ffmpeg", [
      "-nostdin",
      "-v",
      "error",
      "-y",
      "-loop",
      "1",
      "-framerate",
      "25",
      "-i",
      `${W}/slides/slide-${n}.png`,
      "-i",
      `${W}/a/${n}.wav`,
      "-af",
      "apad",
      "-t",
      len,
      "-vf",
      "scale=1600:900,format=yuv420p",
      "-c:v",
      "libx264",
      "-crf",
      "24",
      "-r",
      "25",
      "-c:a",
      "pcm_s16le",
      "-ar",
      "44100",
      "-ac",
      "1",
      `${W}/s-${n}.mov`,
    ]);
    appendFileSync(`${W}/list.txt`, `file 's-${n}.mov'\n`);
  }
  run("ffmpeg", [
    "-nostdin",
    "-v",
    "error",
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    `${W}/list.txt`,
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "-movflags",
    "+faststart",
    OUT,
  ]);
  console.log(`work dir: ${W}`);
}

if (import.meta.main) main();
