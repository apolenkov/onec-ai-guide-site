import { defineConfig } from "eslint/config";
import globals from "globals";

import { standardEslintConfig } from "./standards/eslint.ts";
import { layoutConfig } from "./standards/layout.ts";

export default defineConfig(
  {
    // Файлы Finder, кеш и результаты сборки остаются локально.
    ignores: [
      "**/.DS_Store",
      "node_modules/**",
      "test-results/**",
      "playwright-report/**",
      "coverage/**",
      "dist/**",
      ".cache/**",
      ".build/**",
      // Дистрибутив 1С загружается отдельно и не входит в репозиторий.
      "examples/onec-docker/distro/**",
    ],
  },
  ...layoutConfig({ rootDir: import.meta.dirname }),
  ...standardEslintConfig({ rootDir: import.meta.dirname, browserGlobals: globals.browser }),
  {
    // Страница подключает эти файлы обычным тегом script.
    files: ["**/*.js"],
    languageOptions: { sourceType: "script" },
  },
  {
    // Сайт читают разработчики 1С. Причины отличий от стандарта записаны в standards.local.json.
    files: [
      ".dependency-cruiser.ts",
      "eslint.config.ts",
      "knip.ts",
      "playwright.config.ts",
      "stylelint.config.ts",
      "menu.js",
      "moved-page.js",
      "page-controls.js",
      "courses/**/*.ts",
      "scripts/**/*.ts",
      "tests/**/*.ts",
      "tools/**/*.ts",
    ],
    rules: { "sonarjs/comment-regex": "off" },
  },
);
