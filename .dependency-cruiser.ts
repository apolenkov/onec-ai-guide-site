// Rules of module dependencies for dependency-cruiser: module layering and test boundaries.
import type { IConfiguration } from "dependency-cruiser";

import { standardLayerRules } from "./standards/layout.ts";

const config: IConfiguration = {
  forbidden: [
    // Shared rules: no cycles at run time, no tests in working code, lib lowest, subjects apart.
    ...standardLayerRules,
    {
      name: "scripts-without-tests",
      severity: "error",
      comment: "Working scripts do not import tests.",
      from: { path: "^scripts/" },
      to: { path: "^tests/" },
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
