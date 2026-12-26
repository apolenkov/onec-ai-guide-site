// Configures Prettier with the shared repository standard.
import type { Config } from "prettier";

import standard from "./standards/prettier.json" with { type: "json" };

const config: Config = standard;

export default config;
