// The page of the installation on a Mac. Only this file holds its text and pictures.

import { terminal } from "../components/code.ts";
import type { GuidePage } from "../components/layout.ts";
import { steps } from "../components/lists.ts";

const HEADING = "Установка на Mac";

export const start: GuidePage = {
  output: "start.html",
  heading: HEADING,
  description: "Что поставить на Mac, чтобы запустить код 1С и подключить помощника с ИИ.",
  main: `<h1>${HEADING}</h1>
${steps([
  {
    icon: "terminal",
    title: "Проверить Git",
    content: terminal([["command", "git --version"]]),
  },
])}`,
};
