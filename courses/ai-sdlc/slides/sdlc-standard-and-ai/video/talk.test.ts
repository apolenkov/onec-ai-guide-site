// The talk of the 1C deck: the text built for the voice from talk.md is the one the published video was voiced
// from, it has no Latin letter or digit left, and every form of spoken-words.yaml is used.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

import { narratorLines, readWords, writtenWords } from "../../../../../tools/course/talk.ts";
import { spokenText } from "./build-video-neural.ts";

const talk = readFileSync(new URL("talk.md", import.meta.url), "utf8");
const digest = (text: string): string => createHash("sha256").update(text).digest("hex");

// talk-1c.mp4 (release exports-2026-12-12) was voiced from this text; the TTS cache keys each line
// by its text. A changed sum means a new paid voice-over: that goes only after a yes from the owner, and the
// sums change together with the video.
const VOICED = "46d823ae12b60239336311f2415caa297831e6d590734410791acfae1594b900";
const VOICED_BY_LINE = [
  "48f23de37f8e9b8de3d764e16fbeb260305aea6d704616e1474928d7846f9b40",
  "fb2e02dbd5eff78ca8e3c77673ebfdf66c797e9c7604ab47f16e7b460844128e",
  "5fcce76a2bd37d20d6c56784aa345f31824c2193e604cf73b4b4351c3271c8fa",
  "b56458609f6f11f698b2089167b2e189ca50e8aabf315394122f9d801ecd04b7",
  "c445535021152cc46ca07444705d5a6cd1c93293e4b2c7ae44b29fa1d357bac6",
  "d56891d64fe40fefb13fbf6c34ccba639fab95543a7a6a0656248b145b51a765",
  "d0c76e0d12f1ac3c0b81c97b9e4382fcbff5b050b801609c1013fe0c1f80cbda",
  "1f65ec58d3f39b62e44e554ae9693043085815104985cc8e4dcf2f3bc7a826af",
  "8f60ccec217a675346a84ed02366de82e98ef212eb22244d5a35a0b6b15092c1",
  "5aca8d5c2bd2f5d711fbb2f66761b57786cffabd148e776446e9d82111898330",
  "bc3a48b0cade53cf829661efceb96f80d6edad0f074f28decee4549c4f7db556",
  "e1f6596c2eb0e2c84cd56df8c03157c9cfe0965afffe8d790c524054019e4df7",
  "15479495454286efab08447e2a5c5cd182b393320e30c7c7cdbf2faaaa005efc",
  "f1323245c71beee9ff0b56fbaaad1a0a88769c7a47628aff469966fe9330f59d",
  "00c6d169e3c18ad56f486353e12aaac5bff6389b1683cae0d0b0f60cd3763454",
];

test("озвучка строится из talk.md побайтно той же, по которой сделано видео", () => {
  const text = spokenText(talk);
  assert.deepEqual(text.split("\n").filter(Boolean).map(digest), VOICED_BY_LINE);
  assert.equal(digest(text), VOICED);
});

test("в озвучке нет латиницы, цифр и разметки, и каждое слово словаря нужно", () => {
  spokenText(talk)
    .split("\n")
    .forEach((line) => {
      assert.doesNotMatch(line, /[0-9A-Za-z{}|]/u, line.slice(0, 40));
    });
  const words = readWords(new URL("spoken-words.yaml", import.meta.url), "video/spoken-words.yaml");
  const read = narratorLines(talk).map(writtenWords).join("\n");
  assert.deepEqual(
    Object.keys(words).filter((word) => !read.includes(word)),
    [],
  );
});
