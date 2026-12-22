// Shared ESLint standard for TypeScript and JavaScript: strict types, security, functional style, English comments.
import js from "@eslint/js";
import { type Config, defineConfig } from "eslint/config";
import nodeTest from "eslint-node-test";
import functional from "eslint-plugin-functional";
import security from "eslint-plugin-security";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import sonarjs from "eslint-plugin-sonarjs";
import tseslint from "typescript-eslint";

import { testSyntaxRules } from "./test-syntax.ts";

const MAX_COGNITIVE_COMPLEXITY = 5;
const MAX_CYCLOMATIC_COMPLEXITY = 20;
const MAX_LINES_PER_FUNCTION = 30;
const MAX_DEPTH = 2;
const MAX_PARAMS = 3;
const DUPLICATE_STRING_THRESHOLD = 3;
const IGNORED_MAGIC_NUMBERS = [-1, 0, 1, 2];
// Each pattern stands alone: a repository finds the block it extends by "**/*.test.ts".
const TYPESCRIPT_FILES = ["**/*.ts", "**/*.tsx", "**/*.mts", "**/*.cts"];
const TEST_FILES = ["**/*.test.ts", "**/*.test.tsx", "**/*.test.mts", "**/*.test.cts"];
/** Code without types: a page loads *.js without a build, Node.js runs *.mjs and *.cjs. */
const JAVASCRIPT_FILES = ["**/*.js", "**/*.jsx", "**/*.mjs", "**/*.cjs"];
const LATIN_IDENTIFIER = "^[A-Za-z_$][A-Za-z0-9_$]*$";
const NAMED_EXPORT = { selector: "ExportDefaultDeclaration", message: "Use a named export." };
const NAMED_COLOR = {
  selector:
    ":matches(FunctionDeclaration, ArrowFunctionExpression) Literal[value=/^#[0-9a-fA-F]{3,8}$/]",
  message: "Use a named constant for colors.",
};
const DEFAULT_CONFIG_FILES = [
  "eslint.config.ts",
  "knip.ts",
  ".dependency-cruiser.ts",
  "prettier.config.ts",
  "stylelint.config.ts",
];

const CAMEL_CASE_FUNCTION = { selector: "function", format: ["camelCase"] };
const TYPE_NAME = {
  selector: "typeLike",
  format: ["PascalCase"],
  custom: { regex: LATIN_IDENTIFIER, match: true },
};

type Rules = NonNullable<Config["rules"]>;

/** Rules that need no types: TypeScript and JavaScript follow all of them. */
const UNTYPED_RULES: Rules = {
  eqeqeq: "error",
  "prefer-const": "error",
  "sonarjs/assertions-in-tests": "error",
  "sonarjs/no-ignored-return": "error",
  "sonarjs/anchor-precedence": "error",
  "sonarjs/duplicates-in-character-class": "error",
  "sonarjs/stateful-regex": "error",
  "sonarjs/no-inverted-boolean-check": "error",
  "no-warning-comments": ["error", { terms: ["prettier-ignore"], location: "anywhere" }],
  // Comments are in English: Cyrillic is an error unless the comment carries an "allow-cyrillic: <reason>" exception for quoted Russian text.
  "sonarjs/comment-regex": [
    "error",
    {
      regularExpression: "^(?!.*allow-cyrillic: \\S)[\\s\\S]*[\\u0400-\\u04FF]",
      message:
        "Comments must be in English; Cyrillic is allowed only with an allow-cyrillic reason.",
    },
  ],
  "functional/no-let": ["error", { allowInFunctions: true }],
  "functional/no-classes": "error",
  "functional/no-this-expressions": "error",
  "no-param-reassign": ["error", { props: true }],
  "no-continue": "error",
  "no-labels": "error",
  // Small functions with simple branching.
  "sonarjs/cognitive-complexity": ["error", MAX_COGNITIVE_COMPLEXITY],
  complexity: ["error", MAX_CYCLOMATIC_COMPLEXITY],
  "max-lines-per-function": ["error", { max: MAX_LINES_PER_FUNCTION }],
  "max-depth": ["error", MAX_DEPTH],
  "max-params": ["error", MAX_PARAMS],
  "no-nested-ternary": "error",
  // Identifiers in code are Latin only; strings and non-declaration properties stay free.
  "id-match": ["error", LATIN_IDENTIFIER, { onlyDeclarations: true, properties: false }],
  // Local AST checks for unsafe code patterns.
  "security/detect-bidi-characters": "error",
  "security/detect-child-process": "error",
  "security/detect-eval-with-expression": "error",
  "security/detect-pseudoRandomBytes": "error",
  // Secret and injection checks.
  "sonarjs/hardcoded-secret-signatures": "error",
  "sonarjs/no-hardcoded-secrets": "error",
  "sonarjs/no-hardcoded-passwords": "error",
  "sonarjs/os-command": "error",
  "sonarjs/slow-regex": "error",
  "sonarjs/pseudo-random": "error",
  "sonarjs/no-clear-text-protocols": "error",
  "sonarjs/different-types-comparison": "error",
  "sonarjs/reduce-initial-value": "error",
  "no-template-curly-in-string": "error",
  // Imports in one order; named exports only.
  "simple-import-sort/imports": "error",
  "simple-import-sort/exports": "error",
  "no-restricted-syntax": ["error", NAMED_EXPORT, NAMED_COLOR],
};

const TYPED_RULES: Rules = {
  // TypeScript already checks these three.
  "no-undef": "off",
  "no-unused-vars": "off",
  "no-redeclare": "off",
  "@typescript-eslint/consistent-type-imports": "error",
  "@typescript-eslint/ban-ts-comment": [
    "error",
    { "ts-ignore": true, "ts-nocheck": true, "ts-expect-error": true, "ts-check": false },
  ],
  "@typescript-eslint/no-floating-promises": [
    "error",
    {
      allowForKnownSafeCalls: [{ from: "package", package: "node:test", name: ["test"] }],
    },
  ],
  // Types at module edges, names by kind, every union handled.
  "@typescript-eslint/explicit-module-boundary-types": "error",
  "@typescript-eslint/switch-exhaustiveness-check": "error",
  "@typescript-eslint/naming-convention": ["error", CAMEL_CASE_FUNCTION, TYPE_NAME],
};

export interface StandardEslintOptions {
  readonly rootDir: string;
  readonly literalIgnorePaths?: readonly string[];
  readonly configFiles?: readonly string[];
  /** Names a browser provides to JavaScript, for example `globals.browser`; any other unknown name is an error. */
  readonly browserGlobals?: Readonly<Record<string, boolean>>;
}

const LINTER_OPTIONS = { noInlineConfig: true, reportUnusedDisableDirectives: "error" } as const;
const PLUGINS = { functional, security, sonarjs, "simple-import-sort": simpleImportSort };

function sharedTypeScriptConfig(rootDir: string): Config[] {
  return defineConfig({
    files: TYPESCRIPT_FILES,
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    plugins: PLUGINS,
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: rootDir },
    },
    linterOptions: LINTER_OPTIONS,
    rules: { ...UNTYPED_RULES, ...TYPED_RULES },
  });
}

/**
 * JSX reads a lower-case tag as an HTML element, so a component needs a capital letter. The rule cannot see
 * what a function returns, so any function at the top level of a *.tsx file may have one; a nested one may not.
 */
function componentConfig(): Config {
  const component = {
    selector: "function",
    modifiers: ["global"],
    format: ["camelCase", "PascalCase"],
  };
  return {
    files: ["**/*.tsx"],
    rules: {
      "@typescript-eslint/naming-convention": ["error", CAMEL_CASE_FUNCTION, component, TYPE_NAME],
    },
  };
}

function javaScriptConfig(globals: Readonly<Record<string, boolean>>): Config[] {
  return defineConfig({
    files: JAVASCRIPT_FILES,
    extends: [js.configs.recommended],
    plugins: { ...PLUGINS, "@typescript-eslint": tseslint.plugin },
    languageOptions: { globals: { ...globals }, parserOptions: { ecmaFeatures: { jsx: true } } },
    linterOptions: LINTER_OPTIONS,
    rules: UNTYPED_RULES,
  });
}

function literalConfig(literalIgnorePaths: readonly string[]): Config {
  return {
    files: [...TYPESCRIPT_FILES, ...JAVASCRIPT_FILES],
    // Tests state sample inputs and expected results as literals.
    ignores: [...TEST_FILES, "**/*.check.{ts,mts,cts}", ...literalIgnorePaths],
    rules: {
      "@typescript-eslint/no-magic-numbers": [
        "error",
        { ignore: IGNORED_MAGIC_NUMBERS, ignoreArrayIndexes: true },
      ],
      "sonarjs/no-duplicate-string": ["error", { threshold: DUPLICATE_STRING_THRESHOLD }],
    },
  };
}

function testConfig(): Config {
  return {
    files: TEST_FILES,
    plugins: { "node-test": nodeTest },
    // Tests state colors as literals too, so the color rule is not in this list.
    rules: {
      "node-test/no-only-test": "error",
      "node-test/no-skip-test": "error",
      "node-test/no-todo-test": "error",
      "node-test/prefer-todo": "error",
      "node-test/no-identical-title": "error",
      "node-test/no-constant-assertion": "error",
      "node-test/no-identical-assertion-arguments": "error",
      "no-restricted-syntax": ["error", NAMED_EXPORT, ...testSyntaxRules],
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
  };
}

function configFilesConfig(configFiles: readonly string[]): Config {
  return {
    files: [...configFiles],
    // Config loaders require a default export; color literals still need names.
    rules: { "no-restricted-syntax": ["error", NAMED_COLOR] },
  };
}

/** Builds the shared ESLint config; a repository adds its own layers, paths and exceptions after it. */
export function standardEslintConfig(options: StandardEslintOptions): Config[] {
  return [
    ...sharedTypeScriptConfig(options.rootDir),
    componentConfig(),
    ...javaScriptConfig(options.browserGlobals ?? {}),
    literalConfig(options.literalIgnorePaths ?? []),
    testConfig(),
    configFilesConfig(options.configFiles ?? DEFAULT_CONFIG_FILES),
  ];
}
