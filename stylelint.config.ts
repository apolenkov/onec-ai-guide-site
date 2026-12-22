// Configures Stylelint for authored CSS: all standard rules except Prettier-owned layout and cascade order;
// color, font, url and media notations are normalized, and currentColor keeps its camel-case spelling.
import type { Config } from "stylelint";

// The guide takes the size and the weight of its text only by their roles, from the scales in course-look.css.
const TEXT_SCALES = {
  "font-size": ["/^var\\(--course-text-[a-z0-9]+\\)$/", "inherit"],
  "font-weight": ["/^var\\(--course-weight-[a-z]+\\)$/", "inherit"],
  font: ["inherit"],
};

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
    // CSS keywords are lower-case, while SVG keywords such as currentColor keep their camel-case spelling.
    "value-keyword-case": ["lower", { camelCaseSvgKeywords: true }],
  },
  overrides: [
    {
      files: ["courses/ai-sdlc/site/styles/*.css", "courses/ai-sdlc/slides/training/*.css"],
      rules: { "declaration-property-value-allowed-list": TEXT_SCALES },
    },
  ],
};

export default config;
