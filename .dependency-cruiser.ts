// Границы модулей и тестов для dependency-cruiser.
import type { IConfiguration } from "dependency-cruiser";

import { standardLayerRules } from "./standards/layout.ts";

const config: IConfiguration = {
  forbidden: [
    // В рабочем коде запрещены циклы и зависимости от тестов. Базовый слой lib общий, предметные модули независимы.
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
