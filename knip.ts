import type { KnipConfig } from "knip";

const config: KnipConfig = {
  entry: [
    "scripts/*.ts",
    "tests/**/*.test.ts",
    "tests/e2e/**/*.spec.ts",
    // Точки входа из команд npm и тесты рядом с кодом.
    "courses/ai-sdlc/site/build.ts",
    "courses/**/*.test.ts",
    "tools/**/*.test.ts",
    // Сборка читает браузерные скрипты как текст, поэтому импортов для них нет.
    "**/*.browser.ts",
  ],
  project: ["**/*.ts"],
  // Копия стандарта закреплена контрольной суммой. Её экспорты использует исходный репозиторий.
  ignoreIssues: { "standards/**": ["exports"] },
};

export default config;
