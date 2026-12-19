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
  countCharacters,
  die,
  ensureFolder,
  keychain,
  lineLabel,
  nonEmpty,
  pending,
  type PendingLine,
  post,
  readLines,
  requestFailure,
  splitArgs,
  storeAnswer,
  writeWavs,
} from "./tts.ts";

export const DOC = `Usage: node tts-deepgram.ts OUTDIR SPOKEN.txt [VOICE] [--dry-run]
One wav per input line (NN.wav) from the Deepgram Flux TTS API.
The key comes from the macOS keychain (service "deepgram"), answers are cached in $TTS_CACHE.
--dry-run prints how many characters a run would spend.`;
const PARAMS = "encoding=mp3&mip_opt_out=true";
const USD_PER_1000 = 0.045;
const CHARACTERS_PER_PRICE_UNIT = 1000;
const PAYMENT_REQUIRED_STATUS = 402;
const DEFAULT_VOICE = "flux-vladimir-ru";

export interface Args {
  out: string;
  spoken: string;
  voice: string;
  dryRun: boolean;
}

/** What every request of one run shares: the voice, the key and the proxy ("" goes direct). */
interface Session {
  voice: string;
  key: string;
  proxy: string;
}

/** The arguments of the script, or `undefined` when they do not fit the usage. */
export function parseArgs(argv: readonly string[]): Args | undefined {
  const { positional, dryRun } = splitArgs(argv);
  const [out, spoken, voice = DEFAULT_VOICE, ...extra] = positional;
  if (out === undefined || spoken === undefined || extra.length > 0) return undefined;
  return { out, spoken, voice, dryRun };
}

/** Request parameters that decide the cache key of one line: change them and every line is paid again. */
export function cacheKey(voice: string, text: string): unknown[] {
  return [voice, PARAMS, text];
}

/** What a run would spend, as the first line of the report. */
export function summary(lines: number, todo: number, characters: number): string {
  return (
    `${String(lines)} lines; ${String(todo)} to synthesize, ${String(characters)} characters, ` +
    `about $${((characters / CHARACTERS_PER_PRICE_UNIT) * USD_PER_1000).toFixed(2)}`
  );
}

/** The 402 answer means an empty balance: tell the owner to stop. */
function balanceHint(status: number): string | undefined {
  return status === PAYMENT_REQUIRED_STATUS ? ", the balance is empty: stop" : undefined;
}

/** The mp3 for one line; stops the run with the reason when the request fails. */
function requestSpeech(item: PendingLine, session: Session): Buffer {
  try {
    return post({
      url: `https://api.deepgram.com/v2/speak?model=${session.voice}&${PARAMS}`,
      headers: { Authorization: `Token ${session.key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ text: item.text }),
      proxy: session.proxy,
    });
  } catch (error) {
    return die(requestFailure({ service: "Deepgram", line: item.line, error, hint: balanceHint }));
  }
}

/** Request, keep and report one line, in this order: a stop later must not lose what was paid. */
function synthesizeLine(item: PendingLine, session: Session): void {
  const answer = requestSpeech(item, session);
  if (!answer.length) die(`line ${lineLabel(item.line)}: Deepgram sent an empty answer`);
  storeAnswer(answer, item.file);
  console.log(`${lineLabel(item.line)} synthesized, ${String(item.text.length)} characters`);
}

/** Synthesize the lines one by one; the keychain is asked only when there is something to pay for. */
function synthesize(todo: readonly PendingLine[], voice: string): void {
  if (todo.length === 0) return;
  const key = keychain("deepgram");
  if (!key) die("no keychain item 'deepgram'");
  const proxy = process.env.DEEPGRAM_PROXY ?? "http://127.0.0.1:1301";
  todo.forEach((item) => {
    synthesizeLine(item, { voice, key, proxy });
  });
}

function run({ out, spoken, voice, dryRun }: Args): void {
  const cache = nonEmpty(process.env.TTS_CACHE) ?? join(homedir(), ".cache", "tts-deepgram");
  const cached = (text: string): string => cacheFile(cache, cacheKey(voice, text));
  const lines = readLines(spoken);
  const todo = pending(lines, cached);
  console.log(summary(lines.length, todo.length, countCharacters(todo)));
  if (dryRun) return;
  ensureFolder(cache);
  synthesize(todo, voice);
  writeWavs(lines, out, cached);
}

function main(argv: string[]): void {
  const args = parseArgs(argv);
  if (!args) return die(DOC);
  run(args);
}

if (import.meta.main) main(process.argv.slice(2));
