import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";

import { ROOT } from "../../scripts/lib/site.ts";

// Для каждой зависимости указываем файл, в котором закреплена версия.
const PINNED: Readonly<Record<string, string>> = {
  "github-actions": ".github/workflows",
  npm: "package-lock.json",
};

// Один общий запрос на обновление 1-го и 15-го числа в 09:00 UTC.
const CRONJOB = "0 9 1,15 * *";

const ENTRY_SEPARATOR = /^ {2}- /m;
const ENTRY_PATTERN = /^\s*(?:- )?package-ecosystem:\s*["']?([^"'\s]+)["']?\s*$/m;
const SCHEDULE_HEADER_PATTERN = /^ {4}schedule:[ \t]*$/m;
const TIMEZONE_PATTERN = /^[ \t]+timezone:[ \t]*(?:"UTC"|'UTC'|UTC)[ \t]*$/m;
const CRON_INTERVAL_PATTERN = /^[ \t]+interval:[ \t]*["']?cron["']?[ \t]*$/m;
const CRONJOB_PATTERN = new RegExp(
  `^[ \\t]+cronjob:[ \\t]*["']?${escapeForRegExp(CRONJOB)}["']?[ \\t]*$`,
  "m",
);
const GROUP_REF_PATTERN = /^[ \t]+multi-ecosystem-group:[ \t]*["']?([A-Za-z0-9_-]+)["']?[ \t]*$/m;
const OPEN_PR_LIMIT_PATTERN = /^[ \t]+open-pull-requests-limit:/m;
const PATTERNS_PATTERN = /^[ \t]+patterns:[ \t]*(?:\[[^\]]*\S[^\]]*\]|\n[ \t]+-[ \t]+\S)/m;
const COOLDOWN_PATTERN = /^[ \t]+cooldown:[ \t]*\n[ \t]+default-days:[ \t]*7[ \t]*$/m;
const GROUPS_HEADER_PATTERN = /^multi-ecosystem-groups:[ \t]*$/m;

function escapeForRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function entryFor(config: string, ecosystem: string): string | undefined {
  const entries = config.split(ENTRY_SEPARATOR).slice(1);
  return entries.find((block) => {
    const match = ENTRY_PATTERN.exec(block);
    return match?.[1] === ecosystem;
  });
}

/** Если раздела multi-ecosystem-groups нет, список строк пуст. */
function groupsSection(config: string): string {
  const header = GROUPS_HEADER_PATTERN.exec(config);
  if (header === null) return "";
  const [matched = ""] = header;
  const rest = config.slice(header.index + matched.length);
  const end = rest.search(/^updates:/m);
  return end === -1 ? rest : rest.slice(0, end);
}

/** Если группы нет, возвращаем undefined. */
function groupBlock(section: string, name: string): string | undefined {
  const head = new RegExp(`^ {2}${escapeForRegExp(name)}:[ \\t]*$`, "m").exec(section);
  if (head === null) return undefined;
  const [matched = ""] = head;
  const body = section.slice(head.index + matched.length);
  const end = body.search(/^ {0,3}\S/m);
  return end === -1 ? body : body.slice(0, end);
}

/** Проверяем точное расписание и часовой пояс внутри schedule. */
function hasCronSchedule(block: string): boolean {
  const header = SCHEDULE_HEADER_PATTERN.exec(block);
  if (header === null) return false;
  const rest = block.slice(header.index + header[0].length);
  const end = rest.search(/^ {0,5}\S/m);
  const schedule = end === -1 ? rest : rest.slice(0, end);
  return (
    CRON_INTERVAL_PATTERN.test(schedule) &&
    CRONJOB_PATTERN.test(schedule) &&
    TIMEZONE_PATTERN.test(schedule)
  );
}

function groupProblems(section: string, entry: string, ecosystem: string): string[] {
  const match = GROUP_REF_PATTERN.exec(entry);
  if (match === null) return [`${ecosystem}: no multi-ecosystem-group`];
  const [, name = ""] = match;
  const block = groupBlock(section, name);
  if (block === undefined) return [`${ecosystem}: group "${name}" is not declared`];
  return hasCronSchedule(block)
    ? []
    : [`${ecosystem}: group "${name}" is not cron "${CRONJOB}" in UTC`];
}

/** Для участника общей группы нельзя задавать собственный лимит открытых запросов. */
function memberLimitProblems(entry: string, ecosystem: string): string[] {
  if (!GROUP_REF_PATTERN.test(entry) || !OPEN_PR_LIMIT_PATTERN.test(entry)) return [];
  return [`${ecosystem}: open-pull-requests-limit is not allowed in a multi-ecosystem-group`];
}

function entryProblems(config: string, section: string, ecosystem: string): string[] {
  const entry = entryFor(config, ecosystem);
  if (entry === undefined) return [`${ecosystem}: no entry`];
  return [
    ...(hasCronSchedule(entry) ? [] : [`${ecosystem}: schedule is not cron "${CRONJOB}" in UTC`]),
    ...groupProblems(section, entry, ecosystem),
    ...memberLimitProblems(entry, ecosystem),
    ...(PATTERNS_PATTERN.test(entry) ? [] : [`${ecosystem}: no patterns`]),
    ...(COOLDOWN_PATTERN.test(entry) ? [] : [`${ecosystem}: cooldown default-days is not 7`]),
  ];
}

/** При несовпадении групп выдаём одну общую ошибку. */
function sharedGroupProblems(config: string, ecosystems: readonly string[]): string[] {
  const names = [
    ...new Set(
      ecosystems.flatMap((ecosystem) => {
        const entry = entryFor(config, ecosystem);
        const name = entry === undefined ? undefined : GROUP_REF_PATTERN.exec(entry)?.[1];
        return name === undefined ? [] : [name];
      }),
    ),
  ].sort();
  return names.length > 1
    ? [`entries use different multi-ecosystem-groups: ${names.join(", ")}`]
    : [];
}

function problems(config: string, ecosystems: readonly string[]): string[] {
  const section = groupsSection(config);
  return [
    ...ecosystems.flatMap((ecosystem) => entryProblems(config, section, ecosystem)),
    ...sharedGroupProblems(config, ecosystems),
  ];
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

// Каждый отрицательный пример меняет одно условие в корректной конфигурации.
const GROUP_LINES = [
  "multi-ecosystem-groups:",
  "  all:",
  "    schedule:",
  "      interval: cron",
  `      cronjob: "${CRONJOB}"`,
  "      timezone: UTC",
];

const VALID_ENTRY = [
  '  - package-ecosystem: "npm"',
  "    multi-ecosystem-group: all",
  '    patterns: ["*"]',
  "    schedule:",
  "      interval: cron",
  `      cronjob: "${CRONJOB}"`,
  "      timezone: UTC",
  "    cooldown:",
  "      default-days: 7",
];

const replaced = (lines: readonly string[], from: string, to: string): string[] =>
  lines.map((line) => (line === from ? to : line));

function configWith(
  entries: readonly (readonly string[])[],
  group: readonly string[] = GROUP_LINES,
): string {
  return [...group, "updates:", ...entries.flat(), ""].join("\n");
}

test("Dependabot groups every pinned ecosystem into one pull request on the first and fifteenth of each month in UTC", async () => {
  const pinned = await pinnedEcosystems();
  assert.deepEqual(
    pinned,
    Object.keys(PINNED),
    "a pinned ecosystem has lost its marker file; update PINNED",
  );
  const config = await readFile(path.join(ROOT, ".github/dependabot.yml"), "utf8");
  assert.deepEqual(problems(config, pinned), []);
});

test("an ecosystem scheduled daily instead of on the cron is reported", () => {
  const entry = replaced(VALID_ENTRY, "      interval: cron", "      interval: daily");
  assert.deepEqual(problems(configWith([entry]), ["npm"]), [
    `npm: schedule is not cron "${CRONJOB}" in UTC`,
  ]);
});

test("an ecosystem with a different cronjob is reported", () => {
  const entry = replaced(VALID_ENTRY, `      cronjob: "${CRONJOB}"`, `      cronjob: "0 9 * * 1"`);
  assert.deepEqual(problems(configWith([entry]), ["npm"]), [
    `npm: schedule is not cron "${CRONJOB}" in UTC`,
  ]);
});

test("the former monthly schedule is rejected for a group and its member", () => {
  const oldCron = '      cronjob: "0 9 1 * *"';
  const entry = replaced(VALID_ENTRY, `      cronjob: "${CRONJOB}"`, oldCron);
  const group = replaced(GROUP_LINES, `      cronjob: "${CRONJOB}"`, oldCron);
  assert.deepEqual(problems(configWith([entry], group), ["npm"]), [
    `npm: schedule is not cron "${CRONJOB}" in UTC`,
    `npm: group "all" is not cron "${CRONJOB}" in UTC`,
  ]);
});

const MISSING_ENTRY_TIMEZONE = VALID_ENTRY.filter((line) => line !== "      timezone: UTC");
const MISSING_GROUP_TIMEZONE = GROUP_LINES.filter((line) => line !== "      timezone: UTC");
const BAD_ENTRY_SCHEDULE = `npm: schedule is not cron "${CRONJOB}" in UTC`;
const BAD_GROUP_SCHEDULE = `npm: group "all" is not cron "${CRONJOB}" in UTC`;

const TIMEZONE_CASES = [
  [
    "a missing timezone is reported for a group and its member",
    MISSING_ENTRY_TIMEZONE,
    MISSING_GROUP_TIMEZONE,
    [BAD_ENTRY_SCHEDULE, BAD_GROUP_SCHEDULE],
  ],
  [
    "a timezone outside the schedule does not satisfy the schedule check",
    [...MISSING_ENTRY_TIMEZONE, "      timezone: UTC"],
    GROUP_LINES,
    [BAD_ENTRY_SCHEDULE],
  ],
  [
    "a non-UTC timezone is reported for a group member",
    replaced(VALID_ENTRY, "      timezone: UTC", "      timezone: Europe/Paris"),
    GROUP_LINES,
    [BAD_ENTRY_SCHEDULE],
  ],
  [
    "a non-UTC timezone is reported for a group",
    VALID_ENTRY,
    replaced(GROUP_LINES, "      timezone: UTC", "      timezone: Europe/Paris"),
    [BAD_GROUP_SCHEDULE],
  ],
] as const;

for (const [name, entry, group, expected] of TIMEZONE_CASES) {
  test(name, () => {
    assert.deepEqual(problems(configWith([entry], group), ["npm"]), expected);
  });
}

test("an ecosystem without a multi-ecosystem-group is reported", () => {
  const entry = VALID_ENTRY.filter((line) => !line.includes("multi-ecosystem-group"));
  assert.deepEqual(problems(configWith([entry]), ["npm"]), ["npm: no multi-ecosystem-group"]);
});

test("a group that is not declared in multi-ecosystem-groups is reported", () => {
  const group = replaced(GROUP_LINES, "  all:", "  deps:");
  assert.deepEqual(problems(configWith([VALID_ENTRY], group), ["npm"]), [
    `npm: group "all" is not declared`,
  ]);
});

test("a group whose schedule differs from the agreed cron is reported", () => {
  const group = replaced(GROUP_LINES, `      cronjob: "${CRONJOB}"`, `      cronjob: "30 3 1 * *"`);
  assert.deepEqual(problems(configWith([VALID_ENTRY], group), ["npm"]), [
    `npm: group "all" is not cron "${CRONJOB}" in UTC`,
  ]);
});

test("an ecosystem without patterns is reported", () => {
  const entry = VALID_ENTRY.filter((line) => !line.includes("patterns"));
  assert.deepEqual(problems(configWith([entry]), ["npm"]), ["npm: no patterns"]);
});

test("a cooldown other than seven default-days is reported", () => {
  const entry = replaced(VALID_ENTRY, "      default-days: 7", "      default-days: 3");
  assert.deepEqual(problems(configWith([entry]), ["npm"]), ["npm: cooldown default-days is not 7"]);
});

test("an ecosystem with no entry is reported", () => {
  assert.deepEqual(problems(configWith([VALID_ENTRY]), ["github-actions"]), [
    "github-actions: no entry",
  ]);
});

test("quotes and key order do not matter, and patterns may be a block list", () => {
  const entry = [
    "  - directory: /",
    "    package-ecosystem: npm",
    "    cooldown:",
    "      default-days: 7",
    "    patterns:",
    '      - "*"',
    "    multi-ecosystem-group: 'all'",
    "    schedule:",
    `      cronjob: '${CRONJOB}'`,
    "      timezone: 'UTC'",
    "      interval: cron",
  ];
  assert.deepEqual(problems(configWith([entry]), ["npm"]), []);
});

test("a group member that sets open-pull-requests-limit is reported", () => {
  const entry = [...VALID_ENTRY, "    open-pull-requests-limit: 5"];
  assert.deepEqual(problems(configWith([entry]), ["npm"]), [
    "npm: open-pull-requests-limit is not allowed in a multi-ecosystem-group",
  ]);
});

test("open-pull-requests-limit set on the group itself is not reported", () => {
  const group = [...GROUP_LINES, "    open-pull-requests-limit: 5"];
  assert.deepEqual(problems(configWith([VALID_ENTRY], group), ["npm"]), []);
});

test("entries that reference different groups are reported", () => {
  const group = [
    ...GROUP_LINES,
    "  deps:",
    "    schedule:",
    "      interval: cron",
    `      cronjob: "${CRONJOB}"`,
    "      timezone: UTC",
  ];
  const other = replaced(
    VALID_ENTRY,
    '  - package-ecosystem: "npm"',
    '  - package-ecosystem: "github-actions"',
  );
  const split = replaced(
    other,
    "    multi-ecosystem-group: all",
    "    multi-ecosystem-group: deps",
  );
  assert.deepEqual(problems(configWith([VALID_ENTRY, split], group), ["npm", "github-actions"]), [
    "entries use different multi-ecosystem-groups: all, deps",
  ]);
});

test("entries that reference the same group are not reported", () => {
  const other = replaced(
    VALID_ENTRY,
    '  - package-ecosystem: "npm"',
    '  - package-ecosystem: "github-actions"',
  );
  assert.deepEqual(problems(configWith([VALID_ENTRY, other]), ["npm", "github-actions"]), []);
});
