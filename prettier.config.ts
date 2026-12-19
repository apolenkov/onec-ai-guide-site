// Configures Prettier for the whole repository: width 100 and repository-wide defaults.
import type { Config } from "prettier";

const config: Config = {
  printWidth: 100,
  overrides: [
    {
      // Exception: one table of 71 links that must stay in one piece. With column alignment the file grows from
      // 14 120 to 26 399 bytes, above the 20 000-byte limit of the maintainer's agent-size-guard
      // pre-commit hook; with proseWrap "never" Prettier prints the table wider than printWidth
      // without alignment, and the file stays 14 120 bytes and byte-stable under Prettier.
      files: "courses/ai-sdlc/docs/sdlc-standard/sources/09-sources.md",
      options: { proseWrap: "never" },
    },
  ],
};

export default config;
