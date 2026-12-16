// Tests the Dependabot configuration contract for every pinned ecosystem.
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { ROOT } from "../../scripts/lib/site.ts";

// What the repository pins, and the file that shows it pins that ecosystem.
const PINNED: Readonly<Record<string, string>> = {
  "github-actions": ".github/workflows",
  npm: "package-lock.json",
};

const ENTRY_SEPARATOR = /^ {2}- /m;
const ENTRY_PATTERN = /^\s*(?:- )?package-ecosystem:\s*["']?([^"'\s]+)["']?\s*$/m;
const MONTHLY_PATTERN = /^\s+interval:\s*["']?monthly["']?\s*$/m;
const GROUPED_PATTERN = /^( +)groups:\n\1 +\S/m;

function entryFor(config: string, ecosystem: string): string | undefined {
  const entries = config.split(ENTRY_SEPARATOR).slice(1);
  return entries.find((block) => {
    const match = ENTRY_PATTERN.exec(block);
    return match?.[1] === ecosystem;
  });
}

function entryProblems(config: string, ecosystem: string): string[] {
  const entry = entryFor(config, ecosystem);
  if (entry === undefined) return [`${ecosystem}: no entry`];
  const problems: string[] = [];
  if (!MONTHLY_PATTERN.test(entry)) problems.push(`${ecosystem}: not monthly`);
  if (!GROUPED_PATTERN.test(entry)) problems.push(`${ecosystem}: not grouped`);
  return problems;
}

/** What is wrong with the Dependabot file for the given ecosystems: missing, not monthly or not grouped. */
function problems(config: string, ecosystems: readonly string[]): string[] {
  return ecosystems.flatMap((ecosystem) => entryProblems(config, ecosystem));
}

async function pinnedEcosystems(): Promise<string[]> {
  const pinned: string[] = [];
  for (const [ecosystem, marker] of Object.entries(PINNED)) {
    if (
      await access(path.join(ROOT, marker)).then(
        () => true,
        () => false,
      )
    ) {
      pinned.push(ecosystem);
    }
  }
  return pinned;
}

test("Dependabot covers every pinned ecosystem, monthly and grouped", async () => {
  const pinned = await pinnedEcosystems();
  assert.deepEqual(
    pinned,
    Object.keys(PINNED),
    "a pinned ecosystem has lost its marker file; update PINNED",
  );
  const config = await readFile(path.join(ROOT, ".github/dependabot.yml"), "utf8");
  assert.deepEqual(problems(config, pinned), []);
});

test("a missing, daily or ungrouped ecosystem is reported", () => {
  const config = [
    "version: 2",
    "updates:",
    "  - package-ecosystem: github-actions",
    "    schedule:",
    "      interval: daily",
    "    groups:",
    "      actions:",
    '        patterns: ["*"]',
    "  - package-ecosystem: npm",
    "    schedule:",
    "      interval: monthly",
    "",
  ].join("\n");
  assert.deepEqual(problems(config, ["github-actions", "npm", "pip"]), [
    "github-actions: not monthly",
    "npm: not grouped",
    "pip: no entry",
  ]);
});

test("quotes and key order do not matter, an empty groups key does", () => {
  const config = [
    "updates:",
    '  - package-ecosystem: "npm"',
    "    groups:",
    "      all:",
    '        patterns: ["*"]',
    "    schedule:",
    "      interval: monthly",
    "  - directory: /",
    "    package-ecosystem: github-actions",
    "    groups:",
    "    schedule:",
    "      interval: monthly",
    "",
  ].join("\n");
  assert.deepEqual(problems(config, ["npm", "github-actions"]), ["github-actions: not grouped"]);
});
