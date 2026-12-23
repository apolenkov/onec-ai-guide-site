// Configures Stylelint for authored CSS: all standard rules except Prettier-owned layout and cascade order.
import type { Config } from "stylelint";

const config: Config = {
  extends: ["stylelint-config-standard"],
  rules: {
    // Prettier owns empty lines, so Stylelint does not format CSS.
    "at-rule-empty-line-before": null,
    // Prettier owns empty lines, so Stylelint does not format CSS.
    "comment-empty-line-before": null,
    // Prettier owns whitespace inside comments, so Stylelint does not format CSS.
    "comment-whitespace-inside": null,
    // Prettier owns empty lines, so Stylelint does not format CSS.
    "custom-property-empty-line-before": null,
    // Prettier owns empty lines, so Stylelint does not format CSS.
    "declaration-empty-line-before": null,
    // Prettier owns empty lines, so Stylelint does not format CSS.
    "rule-empty-line-before": null,
    // Reordering selectors by specificity is a taste rewrite; the cascade order is intentional.
    "no-descending-specificity": null,
    // A font variable holds names of fonts, and a name such as Inter keeps its capital letter.
    "value-keyword-case": ["lower", { ignoreProperties: ["/^--course-font-/"] }],
  },
};

export default config;
