// Configures knip: files, exports and packages that nothing uses.
import type { KnipConfig } from "knip";

const config: KnipConfig = {
  entry: [
    "scripts/*.ts",
    "tests/**/*.test.ts",
    "tests/e2e/**/*.spec.ts",
    // Course builds that npm scripts start, tests of the builds and the checks that run by hand.
    "courses/*/slides/build.ts",
    "courses/ai-sdlc/**/*.test.ts",
    "courses/*/**/*.check.ts",
    "courses/ai-sdlc/site/build.ts",
    "courses/ai-sdlc/slides/sdlc-standard-and-ai/video/*.ts",
    "tools/**/*.test.ts",
    // Browser code is read as text by the builds and loaded by pages as .js, so no import reaches it.
    "**/*.browser.ts",
  ],
  project: ["**/*.ts"],
  // The copy of the shared standard is pinned by its hash; the source repository uses all its exports.
  ignoreIssues: { "standards/**": ["exports"] },
  // Programs the builds call by name are installed on the machine, not through npm.
  ignoreBinaries: ["ffmpeg", "ffprobe", "pdfinfo"],
};

export default config;
