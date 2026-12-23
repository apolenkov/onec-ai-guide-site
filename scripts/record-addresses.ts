#!/usr/bin/env node
// Adds the addresses of the current pages to the recorded lists (recorded-addresses.ts). It never removes
// one: when a recorded address is gone from the pages, it names the address, writes nothing and fails.
import { writeFile } from "node:fs/promises";
import path from "node:path";

import { format, resolveConfig } from "prettier";

import { currentAddresses, lostAddresses, mergedAddresses } from "./lib/addresses.ts";
import { ROOT } from "./lib/site.ts";
import release from "./pdf-release.json" with { type: "json" };
import { recorded, splitRecorded } from "./recorded-addresses.ts";

const current = await currentAddresses(ROOT, Object.keys(release.files));
const lost = lostAddresses(recorded, current);
if (lost.length > 0) {
  console.error(
    `Published addresses that lead nowhere now; nothing is recorded:\n${lost.join("\n")}`,
  );
  process.exit(1);
}
const merged = mergedAddresses(recorded, current);
for (const [file, content] of Object.entries(splitRecorded(merged))) {
  const target = path.join(ROOT, file);
  const options = { ...(await resolveConfig(target)), filepath: target };
  await writeFile(target, await format(JSON.stringify(content), options));
}
console.log(`Recorded ${String(Object.keys(merged.pages).length)} pages`);
