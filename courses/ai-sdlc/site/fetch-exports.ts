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

export const tag = "exports-2026-12-12";

/** One export of the release: its name under `site/.exports/`, the release asset and the expected hash. */
export interface ExportFile {
  name: string;
  asset: string;
  sha256: string;
}

export const exportsList: readonly ExportFile[] = [
  {
    name: "training/briefing.pdf",
    asset: "asset-846224235",
    sha256: "643582320e6096f7fce1c2f0926341d8ce6aaed636a4e48a5ea34d0220b7f6cd",
  },
  {
    name: "training/briefing.pptx",
    asset: "asset-846224230",
    sha256: "d865b511880f4514880afdc2f8a1f60f7801e01a563e0757f2589fd15a5ed669",
  },
  {
    name: "docs/decision.docx",
    asset: "asset-846224239",
    sha256: "4b4cd720c28bf84cfc9846129f36a8cdf6bee2b85e358a0c8150bfc408858106",
  },
  {
    name: "docs/decision.pdf",
    asset: "asset-846224244",
    sha256: "6d58e119e1be5d087c107b5e29e072e8f8f74700c9c19fc1f2b7a7145e0e727a",
  },
  {
    name: "docs/operating-model.docx",
    asset: "asset-846224284",
    sha256: "daa2e38292dac84cd4e143137a22fb27a0ddc034e7de7d7552237257d7e694f1",
  },
  {
    name: "docs/operating-model.pdf",
    asset: "asset-846224289",
    sha256: "70024547a15d4ea151b4440fe8fb4a68659ab87e4a36c65c3596691c036f6e5f",
  },
  {
    name: "docs/sdlc-standard.docx",
    asset: "asset-849725539",
    sha256: "21b358fa68db031b7df61cfe75f866e84a0896af3a2e85e851741c83a582a555",
  },
  {
    name: "docs/sdlc-standard.pdf",
    asset: "asset-849725540",
    sha256: "efeaa7a54162a0f935ec541dd6eaf19b2d599b6bd5b2b1a1602eaf187a60bc25",
  },
];

export function sha256Of(data: Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

/** Arguments of `gh` that download one asset of the release into `target`. */
export function downloadArguments(asset: string, target: string): string[] {
  return [
    "release",
    "download",
    tag,
    "-R",
    "apolenkov/onec-ai-guide-site",
    "-p",
    asset,
    "-O",
    target,
    "--clobber",
  ];
}

const matches = (file: string, sha256: string): boolean =>
  existsSync(file) && sha256Of(readFileSync(file)) === sha256;

function fetchExport({ name, asset, sha256 }: ExportFile): void {
  const target = `site/.exports/${name}`;
  if (matches(target, sha256)) return;
  execFileSync("gh", downloadArguments(asset, `${target}.part`), {
    stdio: "inherit",
  });
  if (!matches(`${target}.part`, sha256))
    throw new Error(`sha256 mismatch: ${target}.part`);
  renameSync(`${target}.part`, target);
}

function main(): void {
  process.chdir(`${import.meta.dirname}/..`);
  mkdirSync("site/.exports/docs", { recursive: true });
  mkdirSync("site/.exports/training", { recursive: true });
  for (const file of exportsList) fetchExport(file);
  writeFileSync("site/.exports-tag", `${tag}\n`);
}

if (import.meta.main) main();
