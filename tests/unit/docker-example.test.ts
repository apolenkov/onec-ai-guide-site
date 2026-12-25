// The configuration inside the Docker archive must not lag behind the separately checked BSL files.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

import { ROOT } from "../../scripts/lib/site.ts";

const ARCHIVE = path.join(ROOT, "examples", "onec-docker", "example-config.tar.gz");
const MODULES = [
  ["common-module.bsl", "./CommonModules/ЗаказыПокупателейКлиентСервер/Ext/Module.bsl"],
  ["form-module.bsl", "./Documents/ЗаказПокупателя/Forms/ФормаДокумента/Ext/Form/Module.bsl"],
] as const;

async function source(module: string): Promise<Buffer> {
  return readFile(path.join(ROOT, "examples", "order-address", module));
}

async function differingModules(archive: string): Promise<string[]> {
  const checked = await Promise.all(
    MODULES.map(async ([module, entry]) => {
      const packed = execFileSync("tar", ["-xOzf", archive, entry]);
      return packed.equals(await source(module)) ? [] : [module];
    }),
  );
  return checked.flat();
}

test("Docker archive has exactly the checked BSL module contents", async () => {
  assert.deepEqual(await differingModules(ARCHIVE), []);
});

test("an archive with a stale BSL module identifies that module", async () => {
  const folder = await mkdtemp(path.join(tmpdir(), "docker-module-check-"));
  try {
    const archive = path.join(folder, "stale.tar.gz");
    const entries = MODULES.map(([, entry]) => entry);
    for (const [module, entry] of MODULES) {
      const target = path.join(folder, entry);
      await mkdir(path.dirname(target), { recursive: true });
      const bytes = await source(module);
      await writeFile(
        target,
        module === "common-module.bsl" ? Buffer.concat([bytes, Buffer.from("// stale\n")]) : bytes,
      );
    }
    execFileSync("tar", ["-czf", archive, "-C", folder, ...entries]);
    assert.deepEqual(await differingModules(archive), ["common-module.bsl"]);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});
