// Configures Stylelint for authored CSS: standard rules without formatting or taste rewrites.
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
    // Existing range syntax in media queries is valid; converting it is a taste rewrite.
    "media-feature-range-notation": null,
    // Quotes around font names are valid; changing them is a taste rewrite.
    "font-family-name-quotes": null,
    // Quotes around url() paths are valid; changing them is a taste rewrite.
    "function-url-quotes": null,
    // CSS keywords are case-insensitive and currentColor is the canonical spelling.
    "value-keyword-case": null,
    // Existing color notation is valid and consistent; normalizing it is a taste rewrite.
    "alpha-value-notation": null,
    // Existing color notation is valid and consistent; normalizing it is a taste rewrite.
    "color-function-alias-notation": null,
    // Existing color notation is valid and consistent; normalizing it is a taste rewrite.
    "color-function-notation": null,
    // Hex color length is a style choice with no defect; rewriting colors is a taste change.
    "color-hex-length": null,
  },
};

export default config;
