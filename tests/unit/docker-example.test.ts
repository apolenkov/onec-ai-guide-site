// Конфигурация в архиве Docker должна совпадать с актуальной.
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

const normalizedEntry = (entry: string): string => entry.replace(/^\.\//u, "").normalize("NFC");

async function differingModules(archive: string): Promise<string[]> {
  const entries = execFileSync("tar", ["-tzf", archive], { encoding: "utf8" }).split("\n");
  const checked = await Promise.all(
    MODULES.map(async ([module, entry]) => {
      const matches = entries.filter((name) => normalizedEntry(name) === normalizedEntry(entry));
      assert.equal(matches.length, 1, `archive must contain exactly one ${entry}`);
      const [match] = matches;
      assert.ok(match);
      const packed = execFileSync("tar", ["-xOzf", archive, match]);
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
    // Проверяем составные символы в именах и отсутствие префикса ./.
    const modules = MODULES.map(
      ([module, entry]) => [module, entry.slice(2).normalize("NFD")] as const,
    );
    const entries = modules.map(([, entry]) => entry);
    for (const [module, entry] of modules) {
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

test("Docker quick start keeps destructive volume removal out of the ordinary commands", async () => {
  const readme = await readFile(path.join(ROOT, "examples", "onec-docker", "README.md"), "utf8");
  const commands = readme.slice(readme.indexOf("## Команды"), readme.indexOf("## Пример"));
  const removal = commands.indexOf("### Удаление всех данных");
  assert.ok(removal > 0, "Volume removal needs its own section");
  const ordinary = commands.slice(0, removal);
  const destructive = commands.slice(removal);
  assert.match(ordinary, /docker compose up -d/u);
  assert.match(ordinary, /docker compose stop/u);
  assert.doesNotMatch(ordinary, /docker compose down -v/u);
  assert.match(destructive, /резервную копию[\s\S]*docker compose down -v/u);
  assert.match(destructive, /безвозвратно[\s\S]*docker compose down -v/u);
});

test("all noVNC loopback probes bypass the proxy", async () => {
  for (const [file, count] of [
    ["start.sh", 2],
    ["steps.sh", 1],
  ] as const) {
    const script = await readFile(path.join(ROOT, "examples", "onec-docker", file), "utf8");
    const probes = script
      .split("\n")
      .filter((line) => line.includes("curl ") && line.includes("http://127.0.0.1:6080/vnc.html"));
    assert.equal(probes.length, count, file);
    for (const probe of probes) assert.ok(probe.includes(" --noproxy '*' "), probe);
  }
});
