// Runs the programs of a media build (ffmpeg, ffprobe, pdfinfo) with a UTF-8 locale and stops the build with a message.
import { execFileSync } from "node:child_process";

/** The environment of the programs that run: ours, with a UTF-8 locale so that ffmpeg reads the file names. */
export const childEnv = (): NodeJS.ProcessEnv => ({ ...process.env, LC_ALL: "en_US.UTF-8" });

/** Runs `command` in `cwd` (the current folder by default) with its output on the terminal. */
export function run(command: string, args: readonly string[], cwd?: string): void {
  execFileSync(command, args, { cwd, stdio: "inherit", env: childEnv() });
}

/** The output of `command` run in `cwd` (the current folder by default). */
export function output(command: string, args: readonly string[], cwd?: string): string {
  return execFileSync(command, args, { cwd, encoding: "utf8", env: childEnv() });
}

/** Prints `message` and ends the build with `code`. */
export function fail(message: string, code = 1): never {
  console.error(message);
  return process.exit(code);
}

/** The length of a media file in seconds, as ffprobe reads it. */
export function duration(file: string, cwd?: string): number {
  const args = ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file];
  return Number(output("ffprobe", args, cwd).trim());
}
