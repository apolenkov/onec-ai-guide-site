// A folder of one test, removed when the test ends.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after } from "node:test";

/** Makes an empty folder with the prefix in its name; the calling test removes it. */
export async function temporaryFolder(prefix: string): Promise<string> {
  const folder = await mkdtemp(path.join(tmpdir(), `${prefix}-`));
  after(() => rm(folder, { recursive: true, force: true }));
  return folder;
}
