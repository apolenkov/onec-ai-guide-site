// ESLint for the whole repository: the shared standard, its folder structure and the names a browser provides.
import { defineConfig } from "eslint/config";
import globals from "globals";

import { standardEslintConfig } from "./standards/eslint.ts";
import { layoutConfig } from "./standards/layout.ts";

export default defineConfig(
  {
    // Finder, cache and build output is local and never reaches Git.
    ignores: [
      "**/.DS_Store",
      "node_modules/**",
      "test-results/**",
      "playwright-report/**",
      "coverage/**",
      "dist/**",
      ".cache/**",
      ".build/**",
      // The 1C distribution is a third-party download kept out of Git, not code of this repository.
      "examples/onec-docker/distro/**",
    ],
  },
  ...layoutConfig({ rootDir: import.meta.dirname }),
  ...standardEslintConfig({ rootDir: import.meta.dirname, browserGlobals: globals.browser }),
  {
    // A page loads these files with a plain script tag.
    files: ["**/*.js"],
    languageOptions: { sourceType: "script" },
  },
  {
    // The page of the deck loads notes.js first; it declares these two names for the deck.
    files: ["courses/onec-learning/slides/deck.js"],
    languageOptions: { globals: { slideNotes: "readonly", sources: "readonly" } },
  },
);
