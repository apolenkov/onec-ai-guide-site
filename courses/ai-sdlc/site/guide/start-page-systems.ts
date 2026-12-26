// Data: the three systems of start.html and its two sister pages, and the commands of each. The answers of the Mac are
// the run of start-page-run.ts; OneScript output reconfirmed on Debian 13 x64 on 25 December 2026. The commands of Debian were run on 24 December 2026 in a new Debian 12 (x64, Russian),
// steps 1 to 3 and the removal without its Docker lines: OneScript 2.2.0, VS Code 1.151.1. Its answers were the ones of the Mac but for the version of Git, the word of sha256sum and the words
// of a failed check, which OneScript prints in the language of the system. Nobody has run the commands of
// Windows: their answers are what should come. Steps 4 and 5 were run by the commands of the page on a Mac with an
// Apple processor on 25 December 2026, without the installation of Docker, the log and VS Code; on no other system.
// The commands of EDT were run on no system.
// No files, no network.

import type { TerminalLine } from "./components/screens/code.ts";
import { runs } from "./start-page-run.ts";

export type Os = "windows" | "mac" | "debian";

export type Block = keyof typeof runs;

/** The steps of the page and the removal after them. */
export type Part = "step-1" | "step-2" | "step-3" | "step-4" | "step-5" | "step-6" | "remove";

/** A walk through the page that somebody made on this system. */
interface Walk {
  /** Whose answers stand under the commands. */
  answer: string;
  /** The system and the date, for the line under the map. */
  checked: string;
  /** The parts that were run, each with what of it was not; an empty line says that all of it was. */
  parts: Partial<Record<Part, string>>;
}

export interface System {
  os: Os;
  /** The name in the switch. */
  name: string;
  output: string;
  /** The folder of the example as the reader types it. */
  folder: string;
  /** The command of the test, run in that folder. */
  test: string;
  /** The key that saves, and the one held with it. */
  key: "Cmd" | "Ctrl";
  /** Without it nobody has run anything of the page. */
  walk?: Walk;
  runs: Record<Block, readonly TerminalLine[]>;
  /** Commands whose answers the page does not show. */
  typed: {
    /** When there is no Git. */
    git: readonly string[];
    /** When the terminal does not find Claude Code. */
    path: readonly string[];
    prepare: readonly string[];
    vscode: readonly string[];
    claude: readonly string[];
    edt: readonly string[];
    /** Puts the archive of the learning 1C beside compose.yaml. */
    distro: readonly string[];
    /** Accepts the license, builds and starts the container. */
    up: readonly string[];
    /** The container of 1C, the extension and the folders of the course only. */
    remove: readonly string[];
    /** Programs a reader may have had before the course. */
    removePrograms: readonly string[];
  };
}

export const EXTENSION_COMMAND = "code --install-extension 1c-syntax.language-1c-bsl";
const NO_EXTENSION = "code --uninstall-extension 1c-syntax.language-1c-bsl";
const CLONE = "git clone --depth 1 https://github.com/apolenkov/onec-ai-guide-site.git";
const NAME = 'git config user.name "Student"';
const EMAIL = 'git config user.email "student@example.invalid"';
const SAVE = 'git commit -am "Pickup needs no address"';
const CLAUDE_SH = "curl -fsSL https://claude.ai/install.sh | bash";

const pathTo = (profile: string): string =>
  `echo 'export PATH="$HOME/.local/bin:$PATH"' >> ${profile}`;
/** The browser of Debian saves a file here, under a name in the language of the system. */
const DOWNLOAD_FOLDER = `"$(dir=$(xdg-user-dir DOWNLOAD 2>/dev/null) && [ -n "$dir" ] && printf '%s' "$dir" || printf '%s' "$HOME/Downloads")"`;
const DOWNLOADS = `cd ${DOWNLOAD_FOLDER}`;

const DOCKER_FOLDER = "~/onec-start/onec-ai-guide-site/examples/onec-docker";
const WINDOWS_DOCKER = String.raw`$HOME\onec-start\onec-ai-guide-site\examples\onec-docker`;
const ONEC_ARCHIVE = "training_*_LinuxRun.tar.gz";
const UP = ["ONEC_LICENSE_OK=yes docker compose up -d", "docker compose logs -f"];
/** Only stop the named example. Volumes and the reader’s work remain intact. */
const DOWN_SH = [
  'docker compose -f "$HOME/onec-start/onec-ai-guide-site/examples/onec-docker/compose.yaml" down',
];

const WINDOWS_ARCHIVE = "OneScript-2.2.0-win-x64.zip";
const WINDOWS_SHA256 = "b12f2c44445e19d5c627f63af5cefd3eb7ad4e36b939bbd49c073e0956928267";
const DEBIAN_ARCHIVE = "OneScript-2.2.0-linux-x64.zip";
const DEBIAN_SHA256 = "3b3b0a96e141d6758b74cbf492d5e5c11823bfd92318caff1aaa19bd500f1df7";

/** The block of the Mac with the commands of another system: the answer is the one to expect. */
function retyped(
  block: Block,
  commands: readonly string[],
  answer: readonly TerminalLine[] = runs[block].filter(([kind]) => kind !== "command"),
): readonly TerminalLine[] {
  return [...commands.map((command): TerminalLine => ["command", command]), ...answer];
}

/** A failed check in a Russian Debian: OneScript prints the two values in Russian where the Mac had True and False. */
const inRussian = (block: Block): readonly TerminalLine[] =>
  runs[block]
    .filter(([kind]) => kind !== "command")
    .map(([kind, text]): TerminalLine => [
      kind,
      text.replace("ожидалось False, получено True", "ожидалось Нет, получено Да"),
    ]);

const TEST = "../onescript/bin/oscript test.os";
const WINDOWS_TEST = String.raw`..\onescript\bin\oscript.exe test.os`;
const WINDOWS_FOLDER = String.raw`$HOME\onec-start\order-address`;
const WINDOWS_OPEN = String.raw`cd $HOME\onec-start\order-address`;

const windows: System = {
  os: "windows",
  name: "Windows",
  output: "start-windows.html",
  folder: WINDOWS_FOLDER,
  test: WINDOWS_TEST,
  key: "Ctrl",
  runs: {
    git: retyped("git", ["git --version"], [["ok", "git version 2.…"]]),
    download: retyped(
      "download",
      [
        String.raw`New-Item -ItemType Directory -Force $HOME\onec-start`,
        String.raw`cd $HOME\onec-start`,
        `curl.exe -LO https://github.com/EvilBeaver/OneScript/releases/download/v2.2.0/${WINDOWS_ARCHIVE}`,
        `(Get-FileHash ${WINDOWS_ARCHIVE}).Hash -eq "${WINDOWS_SHA256}"`,
      ],
      [["ok", "True"]],
    ),
    unpack: retyped("unpack", [
      `Expand-Archive ${WINDOWS_ARCHIVE} onescript`,
      String.raw`.\onescript\bin\oscript.exe -version`,
    ]),
    example: retyped("example", [
      CLONE,
      String.raw`Copy-Item -Recurse onec-ai-guide-site\examples\order-address order-address`,
      "cd order-address",
      "git init",
      NAME,
      EMAIL,
      "git add .",
      'git commit -m "start"',
      WINDOWS_TEST,
    ]),
    broken: retyped("broken", [WINDOWS_OPEN, WINDOWS_TEST]),
    restored: retyped("restored", [WINDOWS_OPEN, "git restore common-module.bsl", WINDOWS_TEST]),
    demo: retyped("demo", [
      String.raw`cd $HOME\onec-start`,
      String.raw`.\onescript\bin\oscript.exe demo.os`,
    ]),
    pickupMissing: retyped("pickupMissing", [WINDOWS_OPEN, WINDOWS_TEST]),
    pickupDone: retyped("pickupDone", [WINDOWS_OPEN, WINDOWS_TEST, "git --no-pager diff"]),
    commit: retyped("commit", [WINDOWS_OPEN, SAVE]),
  },
  typed: {
    git: [],
    path: [],
    prepare: ["winget install --id Git.Git -e --source winget"],
    vscode: ["winget install --id Microsoft.VisualStudioCode -e"],
    claude: ["irm https://claude.ai/install.ps1 | iex"],
    edt: [],
    distro: [
      `cd ${WINDOWS_DOCKER}`,
      "New-Item -ItemType Directory -Force distro",
      `Copy-Item $HOME\\Downloads\\${ONEC_ARCHIVE} distro`,
      "Get-ChildItem distro",
    ],
    up: ['$env:ONEC_LICENSE_OK="yes"; docker compose up -d', "docker compose logs -f"],
    remove: [
      String.raw`docker compose -f "$HOME\onec-start\onec-ai-guide-site\examples\onec-docker\compose.yaml" down`,
    ],
    removePrograms: [
      NO_EXTENSION,
      "winget uninstall --id Microsoft.VisualStudioCode -e",
      "winget uninstall --id Git.Git -e",
      String.raw`Remove-Item "$env:USERPROFILE\.local\bin\claude.exe" -Force`,
      String.raw`Remove-Item "$env:USERPROFILE\.local\share\claude" -Recurse -Force`,
    ],
  },
};

const REMOVE_SH = DOWN_SH;
const REMOVE_CLAUDE_SH = ["rm -f ~/.local/bin/claude", "rm -rf ~/.local/share/claude"];

const mac: System = {
  os: "mac",
  name: "Mac",
  output: "start.html",
  folder: "~/onec-start/order-address",
  test: TEST,
  key: "Cmd",
  walk: {
    answer: "Ответ нашего Mac",
    checked: "macOS 27, 23–25.12.2026",
    parts: {
      "step-1": "",
      "step-2": "кроме VS\u00A0Code",
      "step-3": "кроме диалога",
      "step-4": "кроме Docker, журнала",
      "step-5": "кроме VS\u00A0Code",
    },
  },
  runs,
  typed: {
    git: ["xcode-select --install"],
    path: [pathTo("~/.zshrc")],
    prepare: [],
    vscode: [],
    claude: [CLAUDE_SH],
    edt: ["softwareupdate --install-rosetta"],
    distro: [`cd ${DOCKER_FOLDER}`, "mkdir -p distro", `cp ~/Downloads/${ONEC_ARCHIVE} distro/`],
    up: UP,
    remove: REMOVE_SH,
    removePrograms: [NO_EXTENSION, ...REMOVE_CLAUDE_SH],
  },
};

const OPEN = "cd ~/onec-start/order-address";

const debian: System = {
  os: "debian",
  name: "Debian",
  output: "start-debian.html",
  folder: "~/onec-start/order-address",
  test: TEST,
  key: "Ctrl",
  walk: {
    answer: "Ответ нашей Debian",
    checked: "Debian 12, 24.12.2026",
    parts: {
      "step-1": "",
      "step-2": "",
      "step-3": "кроме диалога",
    },
  },
  runs: {
    git: retyped("git", ["git --version"], [["ok", "git version 2.39.5"]]),
    download: retyped(
      "download",
      [
        "mkdir -p ~/onec-start && cd ~/onec-start",
        `curl -LO https://github.com/EvilBeaver/OneScript/releases/download/v2.2.0/${DEBIAN_ARCHIVE}`,
        `echo "${DEBIAN_SHA256}  ${DEBIAN_ARCHIVE}" | sha256sum -c`,
      ],
      [["ok", `${DEBIAN_ARCHIVE}: ЦЕЛ`]],
    ),
    unpack: retyped("unpack", [
      `unzip -q ${DEBIAN_ARCHIVE} -d onescript`,
      "chmod +x onescript/bin/oscript",
      "onescript/bin/oscript -version",
    ]),
    example: retyped("example", [
      CLONE,
      "cp -R onec-ai-guide-site/examples/order-address order-address",
      "cd order-address",
      "git init",
      NAME,
      EMAIL,
      'git add . && git commit -m "start"',
      TEST,
    ]),
    broken: retyped("broken", [OPEN, TEST], inRussian("broken")),
    restored: retyped("restored", [OPEN, "git restore common-module.bsl", TEST]),
    demo: runs.demo,
    pickupMissing: retyped("pickupMissing", [OPEN, TEST], inRussian("pickupMissing")),
    pickupDone: retyped("pickupDone", [OPEN, TEST, "git --no-pager diff"]),
    commit: retyped("commit", [OPEN, SAVE]),
  },
  typed: {
    git: [],
    path: [pathTo("~/.bashrc")],
    prepare: [
      "sudo apt update",
      "sudo apt install git curl unzip ca-certificates gpg libicu72 libssl3",
    ],
    vscode: [`${DOWNLOADS} && sudo apt install ./code_*.deb`],
    claude: [CLAUDE_SH],
    edt: [
      `${DOWNLOADS} && mkdir -p ~/edt && tar -xzf 1c_edt_distr_*.tar.gz -C ~/edt && cd ~/edt && sudo ./1ce-installer`,
    ],
    distro: [
      `cd ${DOCKER_FOLDER} && mkdir -p distro && cp ${DOWNLOAD_FOLDER}/${ONEC_ARCHIVE} distro/`,
    ],
    up: UP,
    remove: REMOVE_SH,
    removePrograms: [
      NO_EXTENSION,
      "sudo apt-get remove code",
      "sudo apt-get remove git",
      ...REMOVE_CLAUDE_SH,
    ],
  },
};

export const systems: readonly System[] = [windows, mac, debian];
