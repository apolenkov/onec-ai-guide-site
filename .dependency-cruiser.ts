// Rules of module dependencies for dependency-cruiser: module layering and test boundaries.
import type { IConfiguration } from "dependency-cruiser";

const config: IConfiguration = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      comment: "Modules form no dependency cycles.",
      from: {},
      to: { circular: true },
    },
    {
      name: "lib-is-the-bottom-layer",
      severity: "error",
      comment: "Shared helpers in scripts/lib import no entry script or test.",
      from: { path: "^scripts/lib/" },
      to: { path: "^(scripts/(?!lib/)|tests/)" },
    },
    {
      name: "scripts-without-tests",
      severity: "error",
      comment: "Working scripts do not import tests.",
      from: { path: "^scripts/" },
      to: { path: "^tests/" },
    },
    {
      name: "code-without-tests",
      severity: "error",
      comment: "Working code does not import a test.",
      from: { pathNot: String.raw`\.(test|spec)\.ts$` },
      to: { path: String.raw`\.(test|spec)\.ts$` },
    },
    {
      name: "tests-stay-in-their-layer",
      severity: "error",
      comment:
        "Unit tests do not import browser scenarios and browser scenarios do not import unit tests.",
      from: { path: "^tests/unit/" },
      to: { path: "^tests/e2e/" },
    },
    {
      name: "browser-tests-without-unit-tests",
      severity: "error",
      comment: "Browser scenarios do not import unit tests.",
      from: { path: "^tests/e2e/" },
      to: { path: "^tests/unit/" },
    },
  ],
  options: {
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    doNotFollow: { path: "node_modules" },
  },
};

export default config;
