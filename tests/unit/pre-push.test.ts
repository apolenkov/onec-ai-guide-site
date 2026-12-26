// Browser checks must not compete with the other pre-push checks for the same CPU and memory.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { parse } from "yaml";

import { ROOT } from "../../scripts/lib/site.ts";

const NON_BROWSER = [
  "format",
  "lint",
  "typecheck",
  "layers",
  "ls-lint",
  "unused",
  "copies",
  "spell",
  "standards-verify",
  "test-site",
] as const;

const SCRIPTS: Readonly<Record<string, string>> = {
  "standards-verify": "standards:verify",
  "test-site": "test:site",
};

function job(name: string, script = name): { name: string; files: string; run: string } {
  return { name, files: "echo package.json", run: `: {files} && node --run ${script}` };
}

test("pre-push runs all ten non-browser checks together before the unchanged browser check", async () => {
  const source = await readFile(path.join(ROOT, "lefthook.yml"), "utf8");
  const config = parse(source) as Record<string, unknown>;
  assert.deepEqual(config["pre-push"], {
    jobs: [
      {
        name: "non-browser",
        group: {
          parallel: true,
          jobs: NON_BROWSER.map((name) => job(name, SCRIPTS[name] ?? name)),
        },
      },
      job("quick-e2e", "test:e2e:quick"),
    ],
  });
});
