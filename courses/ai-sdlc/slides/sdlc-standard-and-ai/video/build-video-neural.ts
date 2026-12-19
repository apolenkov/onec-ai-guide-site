// Builds talk-1c.mp4 from the slides of ../index.html (filled from data/) and the narrator lines of talk.md.
// The spoken text is built from talk.md and spoken-words.yaml (tools/course/talk.ts) into the work folder.
// Voice, TTS=deepgram (paid; TTS is required, there is no default: an empty, missing or other TTS exits 64
// before any work, so the paid service runs only when it is named): the spoken text goes to Deepgram Flux
// (tools/course/tts-deepgram.ts, voice VOICE,
// default flux-vladimir-ru; key from the macOS keychain, requests carry mip_opt_out=true). Answers are cached,
// so unchanged lines cost nothing; `TTS=deepgram npm run build:video -- --dry-run` from the repository
// root only builds the spoken text and shows the cost. Run: `TTS=deepgram npm run build:video`.
// A changed talk text goes to Deepgram only after a new yes from the owner.
// SLIDES_DIR=<folder with slide-01.png ... slide-15.png, relative to this video folder> takes ready slides (`npm run build:deck` or the release)
// instead of rendering them here.
// TTS=qwen runs the official local Qwen3-TTS Gradio demo via tts-neural.ts.
// Its CLI/weights are installed in the local ~/.local/share/tts-qwen3 environment;
// no model is downloaded unless TTS_ONLINE=1 is explicitly set.
// The qwen voice sample is not in Git: QWEN_VOICE_SAMPLE (a wav file) and QWEN_VOICE_TEXT (the words of that
// sample) name your own pair; by default they are .cache/voice/voice-ref.wav and .cache/voice/voice-ref.txt.
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { basename, join, resolve } from "node:path";

import { narratorLines, readWords, voiceText } from "../../../../../tools/course/talk.ts";
import { ttsChoice as chooseTts, USAGE } from "../../../../../tools/course/tts.ts";
import { valueOr } from "../../../../../tools/lib/env.ts";
import {
  type AttemptResult,
  childEnv,
  duration as durationIn,
  fail,
  run as runIn,
  runCommandAttempt,
  runWithRetry,
  workDirectory,
} from "../../../../../tools/lib/media.ts";
import { stageDeck, writePrintPage } from "../../build.ts";

/** The video folder; tools run here, so the relative paths below are the ones they always got. */
const HERE = import.meta.dirname;
const cache = resolve(HERE, "../../../../../.cache");
const TOOLS = join(HERE, "../../../../../tools");
const N = 15;
const OUT = resolve(
  cache,
  "build/standalone/courses/ai-sdlc/slides/sdlc-standard-and-ai/talk-1c.mp4",
);
const SPOKEN = "talk-spoken.txt";
const TALK = join(HERE, "talk.md");
const SAMPLE_DEFAULT = resolve(cache, "voice/voice-ref.wav");
const SAMPLE_TEXT_DEFAULT = resolve(cache, "voice/voice-ref.txt");
const DEFAULT_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const CHROME_TIMEOUT_MS = 30_000;
const PNG_SIGNATURE = Buffer.from("89504e470d0a1a0a", "hex");

const SPEECH_TAIL_SECONDS = 0.6;
const FRAMES_PER_SECOND = 25;

export const pad = (n: number): string => String(n).padStart(2, "0");

/** Scene length: speech plus 0.6 s, rounded up to whole frames at 25 fps. */
export function sceneLength(speechSeconds: number): string {
  const frames = Math.ceil((speechSeconds + SPEECH_TAIL_SECONDS) * FRAMES_PER_SECOND);
  return (frames / FRAMES_PER_SECOND).toFixed(2);
}

/** The arguments of the voice tool of one TTS, from the work folder and the environment. */
type VoiceTool = (workDir: string, env: Readonly<Record<string, string | undefined>>) => string[];

/** The sample of the qwen voice: a wav file and the words said in it. */
const qwenSample = (env: Readonly<Record<string, string | undefined>>): [string, string] => [
  resolve(valueOr(env.QWEN_VOICE_SAMPLE, SAMPLE_DEFAULT)),
  resolve(valueOr(env.QWEN_VOICE_TEXT, SAMPLE_TEXT_DEFAULT)),
];

const VOICES = new Map<string, VoiceTool>([
  [
    "deepgram",
    (workDir, env) => [
      TOOLS + "/course/tts-deepgram.ts",
      `${workDir}/a`,
      `${workDir}/${SPOKEN}`,
      valueOr(env.VOICE, "flux-vladimir-ru"),
    ],
  ],
  [
    "qwen",
    (workDir, env) => ["tts-neural.ts", `${workDir}/a`, `${workDir}/${SPOKEN}`, ...qwenSample(env)],
  ],
]);

/** Arguments of the voice tool for `TTS`; undefined for an unknown voice. */
export function voiceArguments(
  tts: string,
  workDir: string,
  env: Readonly<Record<string, string | undefined>>,
): string[] | undefined {
  return VOICES.get(tts)?.(workDir, env);
}

/** The TTS that the TTS variable names; undefined when it is empty or unknown, so a paid service runs only when named. */
export const ttsChoice = (value: string | undefined): string | undefined =>
  chooseTts(value, VOICES);

const run = (command: string, args: string[]): void => {
  runIn(command, args, HERE);
};

/** The text that goes to the voice: the narrator lines of `talk`, each as it is spoken. */
export const spokenText = (talk: string): string =>
  voiceText(
    talk,
    readWords(new URL("spoken-words.yaml", import.meta.url), "video/spoken-words.yaml"),
  );
const duration = (file: string): number => durationIn(file, HERE);

/** The scene numbers 1 to N. */
const sceneNumbers = (): number[] => Array.from({ length: N }, (_scene, index) => index + 1);

/** Ready slide pictures are copied into the work folder. */
function copyReadySlides(ready: string, workDir: string): void {
  sceneNumbers().forEach((i) => {
    copyFileSync(`${ready}/slide-${pad(i)}.png`, `${workDir}/slides/slide-${pad(i)}.png`);
  });
}

/** The command line of headless Chrome that saves one picture of `url` as `slide`. */
function chromeArguments(profile: string, slide: string, url: string): string[] {
  return [
    "--headless=new",
    "--use-mock-keychain",
    "--disable-gpu",
    "--hide-scrollbars",
    "--force-prefers-reduced-motion",
    `--user-data-dir=${profile}`,
    "--window-size=1600,900",
    "--virtual-time-budget=10000",
    `--screenshot=${slide}`,
    url,
  ];
}

interface CaptureJob {
  chrome: string;
  workDir: string;
  target: string;
  url: string;
}

export function captureSlide(job: CaptureJob): AttemptResult<void> {
  return workDirectory(job.workDir, "slide-capture-", (attempt) => {
    const slide = join(attempt, "slide.png");
    const failure = runCommandAttempt({
      command: job.chrome,
      args: chromeArguments(join(attempt, "chrome"), slide, job.url),
      cwd: HERE,
      env: childEnv(),
      timeoutMs: CHROME_TIMEOUT_MS,
      step: `Chrome screenshot ${basename(job.target)}`,
    });
    if (failure !== undefined) return { ok: false, failure };
    const data = existsSync(slide) ? readFileSync(slide) : Buffer.alloc(0);
    if (data.length === 0 || !data.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
      throw new Error(`Chrome did not write a PNG: ${basename(job.target)}`);
    }
    renameSync(slide, job.target);
    return { ok: true, value: undefined };
  });
}

// slides are rendered from the deck itself (headless Chrome, own temporary profile). The deck fades a slide in
// over .35 s; reduced motion switches the fade off (deck.css), so a capture never lands mid fade-in (slide 2
// came out dark once). The longer virtual-time budget is a second margin for fonts and layout.
function captureSlides(workDir: string): void {
  const chrome = valueOr(process.env.CHROME, DEFAULT_CHROME);
  // The numbers of the deck are marks ({{file.key}}) filled from data/: the capture opens the filled copy.
  const printPage = writePrintPage(stageDeck("sdlc-standard-and-ai", workDir));
  try {
    sceneNumbers().forEach((i) => {
      const slide = `${workDir}/slides/slide-${pad(i)}.png`;
      const url = `file://${printPage}#${String(i)}`;
      runWithRetry({}, () => captureSlide({ chrome, workDir, target: slide, url }));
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

/** The voice sample of the qwen voice is your own pair of files: stop before any work when one is missing. */
function checkQwenSample(): void {
  qwenSample(process.env).forEach((file) => {
    if (!existsSync(file)) fail(`Missing voice sample file ${file}: see video/README.md`, USAGE);
  });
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
  const tts =
    ttsChoice(process.env.TTS) ??
    fail("TTS must be set: TTS=deepgram (paid, see the top of this file) or TTS=qwen", USAGE);
  const workDir = `${cache}/1c-neural-build.${String(process.pid)}`;
  const talk = readFileSync(TALK, "utf8");
  if (narratorLines(talk).length !== N) fail(`need ${String(N)} narrator lines in talk.md`);
  mkdirSync(workDir, { recursive: true });
  writeFileSync(`${workDir}/${SPOKEN}`, spokenText(talk));
  const voice = voiceArguments(tts, workDir, process.env) ?? fail("TTS must be deepgram or qwen");
  if (process.argv.includes("--dry-run")) {
    run(process.execPath, [...voice, "--dry-run"]);
    return;
  }
  prepareSlides(workDir);
  if (tts === "qwen") checkQwenSample();
  run(process.execPath, voice);
  writeFileSync(`${workDir}/list.txt`, "");
  sceneNumbers().forEach((i) => {
    buildScene(workDir, i);
  });
  mkdirSync(resolve(OUT, ".."), { recursive: true });
  joinScenes(workDir);
  console.log(`work dir: ${workDir}`);
}

if (import.meta.main) main();
