#!/usr/bin/env node
// Restore original filenames from the archive release manifest.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";

process.chdir(`${import.meta.dirname}/..`);
const tag = "exports-2026-12-12";
mkdirSync("site/.exports/docs", { recursive: true });
mkdirSync("site/.exports/training", { recursive: true });

const matches = (file: string, sha256: string): boolean =>
  existsSync(file) &&
  createHash("sha256").update(readFileSync(file)).digest("hex") === sha256;

function fetchExport(name: string, asset: string, sha256: string): void {
  const target = `site/.exports/${name}`;
  if (matches(target, sha256)) return;
  execFileSync(
    "gh",
    [
      "release",
      "download",
      tag,
      "-R",
      "apolenkov/onec-ai-guide-site",
      "-p",
      asset,
      "-O",
      `${target}.part`,
      "--clobber",
    ],
    {
      stdio: "inherit",
    },
  );
  if (!matches(`${target}.part`, sha256))
    throw new Error(`sha256 mismatch: ${target}.part`);
  renameSync(`${target}.part`, target);
}

const exportsList: readonly (readonly [string, string, string])[] = [
  [
    "training/briefing.pdf",
    "asset-846224235",
    "643582320e6096f7fce1c2f0926341d8ce6aaed636a4e48a5ea34d0220b7f6cd",
  ],
  [
    "training/briefing.pptx",
    "asset-846224230",
    "d865b511880f4514880afdc2f8a1f60f7801e01a563e0757f2589fd15a5ed669",
  ],
  [
    "docs/decision.docx",
    "asset-846224239",
    "4b4cd720c28bf84cfc9846129f36a8cdf6bee2b85e358a0c8150bfc408858106",
  ],
  [
    "docs/decision.pdf",
    "asset-846224244",
    "6d58e119e1be5d087c107b5e29e072e8f8f74700c9c19fc1f2b7a7145e0e727a",
  ],
  [
    "docs/operating-model.docx",
    "asset-846224284",
    "daa2e38292dac84cd4e143137a22fb27a0ddc034e7de7d7552237257d7e694f1",
  ],
  [
    "docs/operating-model.pdf",
    "asset-846224289",
    "70024547a15d4ea151b4440fe8fb4a68659ab87e4a36c65c3596691c036f6e5f",
  ],
  [
    "docs/sdlc-standard.docx",
    "asset-849725539",
    "21b358fa68db031b7df61cfe75f866e84a0896af3a2e85e851741c83a582a555",
  ],
  [
    "docs/sdlc-standard.pdf",
    "asset-849725540",
    "efeaa7a54162a0f935ec541dd6eaf19b2d599b6bd5b2b1a1602eaf187a60bc25",
  ],
];
for (const [name, asset, sha256] of exportsList)
  fetchExport(name, asset, sha256);
writeFileSync("site/.exports-tag", `${tag}\n`);
