// ESLint for the whole repository: one code standard for TypeScript and page scripts.
import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import functional from "eslint-plugin-functional";
import security from "eslint-plugin-security";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import sonarjs from "eslint-plugin-sonarjs";
import globals from "globals";
import tseslint from "typescript-eslint";

import { standardEslintConfig } from "./standards/eslint.ts";
import { testSyntaxRules } from "./standards/test-syntax.ts";

const LATIN_IDENTIFIER = "^[A-Za-z_$][A-Za-z0-9_$]*$";
const MAX_COMPLEXITY = 5;
const MAX_PARAMS = 3;
const MAX_LINES_PER_FUNCTION = 30;
const MAX_DEPTH = 2;
const DUPLICATE_STRING_THRESHOLD = 3;
const MAGIC_NUMBER_IGNORED = [-1, 0, 1, 2] as const;

const CONFIG_FILES = [
  "eslint.config.ts",
  "prettier.config.ts",
  "playwright.config.ts",
  "knip.ts",
  "stylelint.config.ts",
  ".dependency-cruiser.ts",
];
// Build checks (*.check.ts) run under node --test in npm run test:builds, so they are tests:
// they state sample inputs and expected results like tests do and take the test rules in full.
const TEST_FILES = ["**/*.test.ts", "**/*.spec.ts", "**/*.check.ts"];
const SOURCE_FILES = ["**/*.ts"];

const namedExport = { selector: "ExportDefaultDeclaration", message: "Use a named export." };
const namedColor = {
  selector:
    ":matches(FunctionDeclaration, ArrowFunctionExpression) Literal[value=/^#[0-9a-fA-F]{3,8}$/]",
  message: "Use a named constant for colors.",
};

export default defineConfig(
  ...standardEslintConfig({
    rootDir: import.meta.dirname,
    configFiles: CONFIG_FILES,
    literalIgnorePaths: TEST_FILES,
  }),
  {
    // Finder and cache files are local and never reach Git.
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
    files: ["**/*.js"],
    extends: [js.configs.recommended],
    languageOptions: { sourceType: "script", globals: globals.browser },
  },
  {
    files: SOURCE_FILES,
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    plugins: {
      functional,
      security,
      sonarjs,
      "simple-import-sort": simpleImportSort,
    },
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: "error",
    },
    rules: {
      // TypeScript already checks no-undef.
      "no-undef": "off",
      // TypeScript already checks no-unused-vars.
      "no-unused-vars": "off",
      // TypeScript already checks no-redeclare.
      "no-redeclare": "off",
      eqeqeq: "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "sonarjs/assertions-in-tests": "error",
      "sonarjs/no-ignored-return": "error",
      "sonarjs/anchor-precedence": "error",
      "sonarjs/duplicates-in-character-class": "error",
      "sonarjs/stateful-regex": "error",
      "sonarjs/no-inverted-boolean-check": "error",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-ignore": true, "ts-nocheck": true, "ts-expect-error": true, "ts-check": false },
      ],
      "no-warning-comments": ["error", { terms: ["prettier-ignore"], location: "anywhere" }],
      // Comments are in English: Cyrillic is an error unless the comment carries an
      // "allow-cyrillic: <reason>" exception for quoted Russian text.
      "sonarjs/comment-regex": [
        "error",
        {
          regularExpression: "^(?!.*allow-cyrillic: \\S)[\\s\\S]*[\\u0400-\\u04FF]",
          message:
            "Comments must be in English; Cyrillic is allowed only with an allow-cyrillic reason.",
        },
      ],
      // The node:test runner owns and checks each test() call.
      "@typescript-eslint/no-floating-promises": [
        "error",
        {
          allowForKnownSafeCalls: [
            { from: "package", package: "node:test", name: ["test", "it", "describe", "after"] },
          ],
        },
      ],
      // Loop cursors and in-function state may change; module state stays immutable.
      "functional/no-let": ["error", { allowInFunctions: true }],
      "functional/no-classes": "error",
      "functional/no-this-expressions": "error",
      "no-param-reassign": ["error", { props: true }],
      "no-continue": "error",
      "no-labels": "error",
      // Small functions with simple branching.
      "sonarjs/cognitive-complexity": ["error", MAX_COMPLEXITY],
      "max-lines-per-function": ["error", { max: MAX_LINES_PER_FUNCTION }],
      "max-depth": ["error", MAX_DEPTH],
      "max-params": ["error", MAX_PARAMS],
      "no-nested-ternary": "error",
      // Types at module edges, names by kind, every union handled.
      "@typescript-eslint/explicit-module-boundary-types": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/naming-convention": [
        "error",
        { selector: "function", format: ["camelCase"] },
        {
          selector: "typeLike",
          format: ["PascalCase"],
          custom: { regex: LATIN_IDENTIFIER, match: true },
        },
      ],
      // Identifiers in code are Latin only; strings and non-declaration properties stay free.
      "id-match": ["error", LATIN_IDENTIFIER, { onlyDeclarations: true, properties: false }],
      // Local AST checks for unsafe code patterns.
      "security/detect-bidi-characters": "error",
      "security/detect-child-process": "error",
      "security/detect-eval-with-expression": "error",
      "security/detect-pseudoRandomBytes": "error",
      // Imports in one order; named exports only.
      "simple-import-sort/imports": "error",
      "simple-import-sort/exports": "error",
      "no-restricted-syntax": ["error", namedExport, namedColor],
    },
  },
  {
    files: SOURCE_FILES,
    // Tests and configuration files state sample inputs, expected results and tool options.
    ignores: [...TEST_FILES, ...CONFIG_FILES],
    rules: {
      "@typescript-eslint/no-magic-numbers": [
        "error",
        {
          // -1 marks a failed lookup, 0 starts an index, 1 advances it, 2 halves a length.
          ignore: [...MAGIC_NUMBER_IGNORED],
          // Array indexes name a position, not a value.
          ignoreArrayIndexes: true,
        },
      ],
      "sonarjs/no-duplicate-string": ["error", { threshold: DUPLICATE_STRING_THRESHOLD }],
    },
  },
  {
    files: TEST_FILES,
    rules: {
      "no-restricted-syntax": ["error", namedExport, namedColor, ...testSyntaxRules],
      "sonarjs/no-exclusive-tests": "error",
      "sonarjs/no-skipped-tests": "error",
      "sonarjs/no-duplicate-test-title": "error",
      "sonarjs/no-empty-test-title": "error",
      "sonarjs/no-trivial-assertions": "error",
      "sonarjs/inverted-assertion-arguments": "error",
      "sonarjs/no-incomplete-assertions": "error",
      "sonarjs/assertions-in-test-cases": "error",
      "sonarjs/async-test-assertions": "error",
      "sonarjs/no-incompatible-assertion-types": "error",
      "sonarjs/hooks-before-test-cases": "error",
    },
  },
  {
    files: CONFIG_FILES,
    // Configuration loaders require a default export; color literals still need names.
    rules: { "no-restricted-syntax": ["error", namedColor] },
  },
);
