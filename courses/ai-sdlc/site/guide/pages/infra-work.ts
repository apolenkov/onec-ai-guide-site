// A day of a developer and the parts of ADP, each with the answer whether 1C needs it.

import { day, parts } from "../components/diagrams/net.ts";

export const hours = day([
  { time: "9:00", title: "Вход", text: "открывает свой стол", kind: "onec" },
  { time: "9:15", title: "Ветка", text: "берет задачу", kind: "plain" },
  { time: "9:30", title: "Код", text: "пишет, отлаживает в EDT", kind: "onec" },
  { time: "14:00", title: "Отправка", text: "просит слить ветку", kind: "plain" },
  { time: "14:05", title: "Сборка", text: "полчаса, человек свободен", kind: "onec" },
  { time: "15:00", title: "Ревью", text: "исправляет замечания", kind: "plain" },
  { time: "16:30", title: "Слияние", text: "разрешает коллега", kind: "person" },
  { time: "ночь", title: "Тест", text: "база обновляется сама", kind: "onec" },
]);

export const needed = parts([
  { icon: "tree", title: "GitFlic", text: "код, задачи, слияния", answer: "нужно", needed: true },
  {
    icon: "box",
    title: "Боцман",
    text: "Kubernetes под платформой",
    answer: "основа",
    needed: true,
  },
  {
    icon: "terminal",
    title: "Портал",
    text: "шаблоны Go, Java, Python, C#, TypeScript, React",
    answer: "шаблона 1С нет",
  },
  { icon: "up", title: "ArgoCD", text: "выкладка в Kubernetes", answer: "не для базы 1С, оценка" },
  {
    icon: "ai",
    title: "ИИ-агенты",
    text: "правят код и просят слить; работают в отдельной среде на подчиненном кластере",
    answer: "модель и 1С не названы",
  },
  { icon: "code", title: "OpenIDE", text: "редактор", answer: "планов по 1С не объявили" },
]);
