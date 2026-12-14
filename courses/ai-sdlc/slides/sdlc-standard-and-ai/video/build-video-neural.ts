// Builds talk-1c.mp4 from the slides of ../index.html (filled from data/) and talk-spoken.txt.
// Voice, TTS=deepgram (default): talk-spoken.txt goes to Deepgram Flux (tools/tts-deepgram.ts, voice VOICE,
// default flux-vladimir-ru; key from the macOS keychain, requests carry mip_opt_out=true). Answers are cached,
// so unchanged lines cost nothing; from the workspace root
// `npm run tts:deepgram -- x courses/ai-sdlc/slides/sdlc-standard-and-ai/video/talk-spoken.txt --dry-run`
// A changed talk text goes to Deepgram or ElevenLabs only after a new yes from the owner.
// SLIDES_DIR=<folder with slide-01.png ... slide-15.png, relative to this video folder> takes ready slides (`npm run deck:onec` or the release)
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
import { valueOr } from "../../env.ts";

/** The video folder; tools run here, so the relative paths below are the ones they always got. */
const HERE = import.meta.dirname;
const DECK = join(HERE, "..");
const TOOLS = join(HERE, "../../../../../tools");
const N = 15;
const OUT = "talk-1c.mp4";
const SPOKEN = "talk-spoken.txt";
const sample = "voice/female-ref.wav";
const sampleSha256 = "267462a15958d83e5b6619fac120e596ae53a70db3636275a6d04213a3fd8bc2";
const DEFAULT_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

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
      valueOr(env.VOICE, "flux-vladimir-ru"),
    ],
    elevenlabs: () => [
      TOOLS + "/tts-elevenlabs.ts",
      `${workDir}/a`,
      SPOKEN,
      valueOr(env.VOICE_ID, "zWSsRd3J6WyZFl12aGMB"),
    ],
    qwen: () => ["tts-neural.ts", `${workDir}/a`, SPOKEN, sample, "voice/female-ref.txt"],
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

/** The scene numbers 1 to N. */
const sceneNumbers = (): number[] => Array.from({ length: N }, (_scene, index) => index + 1);

/** Ready slide pictures are copied into the work folder. */
function copyReadySlides(ready: string, workDir: string): void {
  sceneNumbers().forEach((i) => {
    copyFileSync(`${ready}/slide-${pad(i)}.png`, `${workDir}/slides/slide-${pad(i)}.png`);
  });
}

/** The command line of headless Chrome that saves one picture of `url` as `slide`. */
function chromeArguments(workDir: string, slide: string, url: string): string[] {
  return [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--force-prefers-reduced-motion",
    `--user-data-dir=${workDir}/chrome`,
    "--window-size=1600,900",
    "--virtual-time-budget=10000",
    `--screenshot=${slide}`,
    url,
  ];
}

// slides are rendered from the deck itself (headless Chrome, own temporary profile). The deck fades a slide in
// over .35 s; reduced motion switches the fade off (deck.css), so a capture never lands mid fade-in (slide 2
// came out dark once). The longer virtual-time budget is a second margin for fonts and layout.
function captureSlides(workDir: string): void {
  const chrome = valueOr(process.env.CHROME, DEFAULT_CHROME);
  // The numbers of the deck are marks ({{file.key}}) filled from data/: the capture opens the filled copy.
  const printPage = writePrintPage(DECK);
  try {
    sceneNumbers().forEach((i) => {
      const slide = `${workDir}/slides/slide-${pad(i)}.png`;
      const args = chromeArguments(workDir, slide, `file://${printPage}#${i}`);
      execFileSync(chrome, args, { cwd: HERE, stdio: "ignore" });
    });
  } finally {
    unlinkSync(printPage);
  }
}

/** Puts the 15 slide pictures into `workDir/slides`: copied from SLIDES_DIR when it is set, else rendered. */
function prepareSlides(workDir: string): void {
  mkdirSync(`${workDir}/slides`, { recursive: true });
  const ready = process.env.SLIDES_DIR && resolve(HERE, process.env.SLIDES_DIR);
  if (ready) copyReadySlides(ready, workDir);
  else captureSlides(workDir);
}

/** The voice sample of the qwen voice: downloaded from the release if missing, and checked by its hash. */
function checkQwenSample(): void {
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
  if (createHash("sha256").update(readFileSync(samplePath)).digest("hex") !== sampleSha256)
    fail(`sha256 mismatch: ${sample}`);
}

/** The ffmpeg arguments that make the clip of scene `n` from its picture and its sound, `len` seconds long. */
function sceneArguments(workDir: string, n: string, len: string): string[] {
  return [
    ["-nostdin", "-v", "error", "-y", "-loop", "1", "-framerate", "25"],
    ["-i", `${workDir}/slides/slide-${n}.png`, "-i", `${workDir}/a/${n}.wav`],
    ["-af", "apad", "-t", len, "-vf", "scale=1600:900,format=yuv420p"],
    ["-c:v", "libx264", "-crf", "24", "-r", "25"],
    ["-c:a", "pcm_s16le", "-ar", "44100", "-ac", "1", `${workDir}/s-${n}.mov`],
  ].flat();
}

function buildScene(workDir: string, i: number): void {
  const n = pad(i);
  // scene length: speech plus 0.6 s, rounded up to whole frames, so picture and sound of a scene are equally long.
  // The sound stays PCM until the scenes are joined: AAC per scene leaves extra samples at every joint.
  const len = sceneLength(duration(`${workDir}/a/${n}.wav`));
  run("ffmpeg", sceneArguments(workDir, n, len));
  appendFileSync(`${workDir}/list.txt`, `file 's-${n}.mov'\n`);
}

/** Joins the scene clips listed in `workDir/list.txt` into the video. */
function joinScenes(workDir: string): void {
  run(
    "ffmpeg",
    [
      ["-nostdin", "-v", "error", "-y", "-f", "concat", "-safe", "0"],
      ["-i", `${workDir}/list.txt`, "-c:v", "copy", "-c:a", "aac", "-b:a", "128k"],
      ["-movflags", "+faststart", OUT],
    ].flat(),
  );
}

function main(): void {
  process.env.LC_ALL = "en_US.UTF-8";
  const workDir = `${valueOr(process.env.TMPDIR, tmpdir())}/1c-neural-build.${process.pid}`;
  const tts = valueOr(process.env.TTS, "deepgram");
  mkdirSync(workDir, { recursive: true });
  if (lines(SPOKEN).length !== N) fail(`need ${N} spoken lines`);
  prepareSlides(workDir);
  const voice =
    voiceArguments(tts, workDir, process.env) ?? fail("TTS must be deepgram, elevenlabs or qwen");
  if (tts === "qwen") checkQwenSample();
  run(process.execPath, voice);
  writeFileSync(`${workDir}/list.txt`, "");
  sceneNumbers().forEach((i) => {
    buildScene(workDir, i);
  });
  joinScenes(workDir);
  console.log(`work dir: ${workDir}`);
}

if (import.meta.main) main();
