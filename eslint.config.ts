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
    ],
  },
  {
    // npm run restore:pdf puts these release files on the disk; .gitignore keeps them out of Git.
    ignores: [
      "docs/{decision,operating-model}.pdf",
      "training/briefing.{pdf,pptx}",
      "downloads/knowledge-map.pdf",
    ],
  },
  ...layoutConfig({ rootDir: import.meta.dirname }),
  ...standardEslintConfig({ rootDir: import.meta.dirname, browserGlobals: globals.browser }),
  {
    // Playwright loads its settings only by a default export.
    files: ["playwright.config.ts"],
    rules: { "no-restricted-syntax": "off" },
  },
  {
    // A page loads these files with a plain script tag.
    files: ["**/*.js"],
    languageOptions: { sourceType: "script" },
  },
);
