import js from "@eslint/js";
import globals from "globals";

// Node runs the .ts files by stripping types; ESLint reads them with its own parser, so they use
// no TypeScript-only syntax.
export default [
  { ignores: ["node_modules/", "test-results/", "playwright-report/"] },
  js.configs.recommended,
  {
    // Page scripts are classic deferred scripts loaded by the HTML.
    files: ["*.js"],
    languageOptions: { sourceType: "script", globals: globals.browser },
  },
  {
    files: ["**/*.ts"],
    languageOptions: { sourceType: "module", globals: globals.node },
  },
  {
    // Browser tests pass callbacks to page.evaluate(), which run inside the page.
    files: ["tests/e2e/**/*.ts"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
];
