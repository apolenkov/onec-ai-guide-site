// Configures knip: files, exports and packages that nothing uses.
import type { KnipConfig } from "knip";

const config: KnipConfig = {
  entry: ["scripts/*.ts", "tests/**/*.test.ts", "tests/e2e/**/*.spec.ts"],
  project: ["**/*.ts"],
};

export default config;
