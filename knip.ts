// Configures knip: files, exports and packages that nothing uses.
import type { KnipConfig } from "knip";

const config: KnipConfig = {
  entry: [
    "scripts/*.ts",
    "tests/**/*.test.ts",
    "tests/e2e/**/*.spec.ts",
    // Builds that npm scripts start and the tests next to the code.
    "courses/ai-sdlc/site/build.ts",
    "courses/**/*.test.ts",
    "tools/**/*.test.ts",
    // Browser code is read as text by the builds and loaded by pages as .js, so no import reaches it.
    "**/*.browser.ts",
  ],
  project: ["**/*.ts"],
  // The copy of the shared standard is pinned by its hash; the source repository uses all its exports.
  ignoreIssues: { "standards/**": ["exports"] },
};

export default config;
