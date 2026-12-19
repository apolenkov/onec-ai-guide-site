/**
 * The talk of a deck (talk.md) and its voice-over text. The narrator lines start with "> "; `{written|spoken}`
 * is a word said here otherwise than the words file says. The words file (YAML) maps a written form, an
 * abbreviation for example, to how it sounds; a form is replaced only where it stands as a whole word.
 */
import { readFileSync } from "node:fs";

import { parse } from "yaml";

import { asRecord, stringAt } from "../diagrams/shape.ts";

/** How the written forms of the narrator lines sound: written form to spoken form. */
export type Words = Record<string, string>;

const WORD = /\{([^{}|]+)\|([^{}|]+)\}/gu;

/** The narrator lines of talk.md: the ones that start with "> ", without the mark. */
export const narratorLines = (talk: string): string[] =>
  talk
    .split("\n")
    .filter((line) => line.startsWith("> "))
    .map((line) => line.slice(2));

/** A line as it is read: every `{written|spoken}` as written. */
export const writtenWords = (line: string): string => line.replace(WORD, (_, word: string) => word);

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

/** Replaces every written form of `words` that stands as a whole word; longer forms go first. */
function sayWords(text: string, words: Words): string {
  const keys = Object.keys(words).sort((a, b) => b.length - a.length);
  if (keys.length === 0) return text;
  const any = new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${keys.map(escape).join("|")})(?![\\p{L}\\p{N}])`,
    "gu",
  );
  return text.replace(any, (word) => words[word] ?? word);
}

/** A line as the voice says it: every `{written|spoken}` as spoken, then the forms of `words`. */
export const spokenWords = (line: string, words: Words): string =>
  sayWords(
    line.replace(WORD, (_, _written: string, sound: string) => sound),
    words,
  );

/**
 * The text that goes to the voice: one narrator line per slide, each as spoken. `before` turns the marks
 * of a deck that has more of them (number labels) into words first.
 */
export const voiceText = (
  talk: string,
  words: Words,
  before: (line: string) => string = (line) => line,
): string =>
  narratorLines(talk)
    .map((line) => spokenWords(before(line), words) + "\n")
    .join("");

/** A words file: every written form maps to a text; `name` is how errors call the file. */
export function parseWords(raw: unknown, name: string): Words {
  const root = asRecord(raw, name);
  return Object.fromEntries(Object.keys(root).map((key) => [key, stringAt(root, key, name)]));
}

/** Reads the words file at `url`. */
export const readWords = (url: URL, name: string): Words =>
  parseWords(parse(readFileSync(url, "utf8")), name);
