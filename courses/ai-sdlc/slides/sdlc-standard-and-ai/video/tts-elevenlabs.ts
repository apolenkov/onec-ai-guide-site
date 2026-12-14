/**
 * Usage: node tts-elevenlabs.ts OUTDIR SPOKEN.txt VOICE_ID [--dry-run]
 * One wav per input line (NN.wav) from the ElevenLabs API, model eleven_multilingual_v2.
 * The text leaves the Mac: use it only for text cleared for this service.
 * The key and the proxy come from the macOS keychain (services "elevenlabs" and, if present,
 * "elevenlabs-proxy"); nothing secret is printed. Answers are cached by voice, model, settings
 * and text in $TTS_CACHE (default ~/.cache/tts-elevenlabs), so a rebuild spends characters
 * only on the lines that changed. --dry-run prints how many characters a run would spend.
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

const DOC = `Usage: node tts-elevenlabs.ts OUTDIR SPOKEN.txt VOICE_ID [--dry-run]
One wav per input line (NN.wav) from the ElevenLabs API.
The key and the proxy come from the macOS keychain, answers are cached in $TTS_CACHE.
--dry-run prints how many characters a run would spend.`;
const MODEL = "eleven_multilingual_v2";
const SETTINGS = { stability: 0.55, similarity_boost: 0.75, style: 0.1, use_speaker_boost: true };

const args = process.argv.slice(2).filter((argument) => argument !== "--dry-run");
const dry = args.length !== process.argv.length - 2;
if (args.length !== 3) {
  console.error(DOC);
  process.exit(1);
}
const [out, spoken, voice] = args;
const cache = process.env.TTS_CACHE || join(homedir(), ".cache", "tts-elevenlabs");
const lines = readLines(spoken);
const todo = pending(lines, (text) => cacheFile(cache, [voice, MODEL, SETTINGS, text]));
const characters = todo.reduce((sum, item) => sum + item.text.length, 0);
console.log(`${lines.length} lines; ${todo.length} to synthesize, ${characters} characters`);
if (dry) process.exit(0);

ensureFolder(cache);
if (todo.length) {
  const api = keychain("elevenlabs");
  const proxy = keychain("elevenlabs-proxy");
  if (!api) die("no keychain item 'elevenlabs'");
  for (const item of todo) {
    let answer: Buffer;
    try {
      answer = post(
        `https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`,
        { "xi-api-key": api, "Content-Type": "application/json" },
        JSON.stringify({ text: item.text, model_id: MODEL, voice_settings: SETTINGS }),
        proxy,
      );
    } catch (error) {
      if (error instanceof HttpError) {
        die(`line ${String(item.line).padStart(2, "0")}: ElevenLabs answered ${error.status}: ${error.body.slice(0, 300)}`);
      }
      die(`line ${String(item.line).padStart(2, "0")}: cannot reach ElevenLabs: ${(error as Error).message}`);
    }
    storeAnswer(answer, item.file);
    console.log(`${String(item.line).padStart(2, "0")} synthesized, ${item.text.length} characters`);
  }
}

ensureFolder(out);
lines.forEach((text, index) => {
  const name = `${String(index + 1).padStart(2, "0")}.wav`;
  writeWav(cacheFile(cache, [voice, MODEL, SETTINGS, text]), join(out, name));
});
