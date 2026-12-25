// Configures Stylelint for authored CSS: all standard rules except cascade order.
import type { Config } from "stylelint";

const config: Config = {
  extends: ["stylelint-config-standard"],
  rules: {
    // A font variable holds names of fonts, and a name such as Inter keeps its capital letter.
    "value-keyword-case": ["lower", { ignoreProperties: ["/^--course-font-/"] }],
  },
};

export default config;
