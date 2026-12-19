// Restore original filenames from the archive release manifest.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const directory = process.env.ONEC_EXPORTS ?? "../../.cache/onec-exports";
export const tag = "exports-2026-12-12";

/** One export of the release: its name under the export cache, the release asset and the expected hash. */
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
    name: "docs/decision.pdf",
    asset: "asset-846224244",
    sha256: "6d58e119e1be5d087c107b5e29e072e8f8f74700c9c19fc1f2b7a7145e0e727a",
  },
  {
    name: "docs/operating-model.pdf",
    asset: "asset-846224289",
    sha256: "70024547a15d4ea151b4440fe8fb4a68659ab87e4a36c65c3596691c036f6e5f",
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

/** Downloads missing exports into `targetDirectory`, checking every hash and verifying cached files. */
export function fetchExports(
  targetDirectory: string,
  list: readonly ExportFile[] = exportsList,
  env: NodeJS.ProcessEnv = process.env,
): void {
  list.forEach(({ name, asset, sha256 }) => {
    const target = `${targetDirectory}/${name}`;
    if (matches(target, sha256)) return;
    mkdirSync(dirname(target), { recursive: true });
    const partial = `${target}.part`;
    execFileSync("gh", downloadArguments(asset, partial), {
      stdio: "inherit",
      env,
    });
    if (!matches(partial, sha256)) {
      rmSync(partial, { force: true });
      throw new Error(`sha256 mismatch: ${partial}`);
    }
    renameSync(partial, target);
  });
}

function main(): void {
  process.chdir(`${import.meta.dirname}/..`);
  mkdirSync(directory, { recursive: true });
  fetchExports(directory, exportsList);
  writeFileSync(directory + "-tag", `${tag}\n`);
}

if (import.meta.main) main();
