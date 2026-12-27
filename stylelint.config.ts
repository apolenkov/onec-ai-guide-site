// Для исходных стилей действуют стандартные правила, кроме порядка каскада.
import type { Config } from "stylelint";

const config: Config = {
  extends: ["stylelint-config-standard"],
  rules: {
    // Переменные шрифта содержат названия, например Inter.
    "value-keyword-case": ["lower", { ignoreProperties: ["/^--course-font-/"] }],
  },
};

export default config;
