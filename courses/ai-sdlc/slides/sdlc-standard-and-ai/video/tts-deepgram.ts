/**
 * Usage: node tts-deepgram.ts OUTDIR SPOKEN.txt [VOICE] [--dry-run]
 * One wav per input line (NN.wav) from the Deepgram Flux TTS API (/v2/speak), default voice flux-vladimir-ru.
 * The text leaves the Mac: use it only for text the owner cleared for this service.
 * Every request carries mip_opt_out=true (the text is not used to train Deepgram models).
 * The key comes from the macOS keychain (service "deepgram") and is never printed. The request goes through
 * $DEEPGRAM_PROXY (default http://127.0.0.1:1301, set it to an empty string to go direct). Answers are cached
 * by voice, parameters and text in $TTS_CACHE (default ~/.cache/tts-deepgram), so a rebuild spends money only
 * on the lines that changed. --dry-run prints how many characters a run would spend.
 */
import { homedir } from "node:os";
import { join } from "node:path";
import {
  cacheFile,
  die,
  ensureFolder,
  HttpError,
  keychain,
  pending,
  post,
  readLines,
  storeAnswer,
  writeWav,
} from "../../../../../tools/tts.ts";

export const DOC = `Usage: node tts-deepgram.ts OUTDIR SPOKEN.txt [VOICE] [--dry-run]
One wav per input line (NN.wav) from the Deepgram Flux TTS API.
The key comes from the macOS keychain (service "deepgram"), answers are cached in $TTS_CACHE.
--dry-run prints how many characters a run would spend.`;
const PARAMS = "encoding=mp3&mip_opt_out=true";
const USD_PER_1000 = 0.045;
const DEFAULT_VOICE = "flux-vladimir-ru";

function usage(): never {
  console.error(DOC);
  process.exit(1);
}

const args = process.argv.slice(2).filter((argument) => argument !== "--dry-run");
const dry = args.length !== process.argv.length - 2;
if (args.length !== 2 && args.length !== 3) usage();
const [out, spoken] = args;
const voice = args[2] ?? DEFAULT_VOICE;
const cache = process.env.TTS_CACHE || join(homedir(), ".cache", "tts-deepgram");
const lines = readLines(spoken);
const todo = pending(lines, (text) => cacheFile(cache, [voice, PARAMS, text]));
const characters = todo.reduce((sum, item) => sum + item.text.length, 0);
console.log(
  `${lines.length} lines; ${todo.length} to synthesize, ${characters} characters, ` +
    `about $${((characters / 1000) * USD_PER_1000).toFixed(2)}`,
);
if (dry) process.exit(0);

ensureFolder(cache);
if (todo.length) {
  const key = keychain("deepgram");
  if (!key) die("no keychain item 'deepgram'");
  const proxy = process.env.DEEPGRAM_PROXY ?? "http://127.0.0.1:1301";
  for (const item of todo) {
    let answer: Buffer;
    try {
      answer = post(
        `https://api.deepgram.com/v2/speak?model=${voice}&${PARAMS}`,
        { Authorization: `Token ${key}`, "Content-Type": "application/json" },
        JSON.stringify({ text: item.text }),
        proxy,
      );
    } catch (error) {
      if (error instanceof HttpError) {
        const why = error.status === 402 ? ", the balance is empty: stop" : `: ${error.body.slice(0, 300)}`;
        die(`line ${String(item.line).padStart(2, "0")}: Deepgram answered ${error.status}${why}`);
      }
      die(`line ${String(item.line).padStart(2, "0")}: cannot reach Deepgram: ${(error as Error).message}`);
    }
    if (!answer.length) die(`line ${String(item.line).padStart(2, "0")}: Deepgram sent an empty answer`);
    storeAnswer(answer, item.file);
    console.log(`${String(item.line).padStart(2, "0")} synthesized, ${item.text.length} characters`);
  }
}

ensureFolder(out);
lines.forEach((text, index) => {
  const name = `${String(index + 1).padStart(2, "0")}.wav`;
  writeWav(cacheFile(cache, [voice, PARAMS, text]), join(out, name));
});
