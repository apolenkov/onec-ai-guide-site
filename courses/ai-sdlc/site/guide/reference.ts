// Ссылки этапов ведут на результаты работы в репозитории примера.

import { EXAMPLE_URL } from "../../../../scripts/lib/site.ts";
import type { Proof } from "./components/walk.ts";

export const REFERENCE = EXAMPLE_URL;
export const PLATFORM_TRIALS = `${REFERENCE}/blob/main/tests/platform/README.md`;

const proof = (text: string, path: string): Proof => ({
  text,
  href: `${REFERENCE}/${path}`,
});

export const standardProofs = {
  requirements: proof("Просьба и постановка", "blob/main/intent.md"),
  design: proof("Три решения и почему так", "blob/main/docs/adr/README.md"),
  code: proof("Правка целиком", "pull/2/files"),
  review: proof("Правка, которую проверка не пропустила", "pull/12"),
  tests: proof("Все проверки и что они ловят", "blob/main/docs/gates.md"),
  delivery: proof("Готовая версия 1.1.1", "releases/tag/v1.1.1"),
  support: proof("Как нашли ошибку", "issues/4"),
} as const;

export const aiProofs = {
  requirements: proof(
    "Задание ИИ дословно",
    "blob/main/docs/ai.md#что-поймали-ворота-чужое-имя-функции",
  ),
  code: proof("Правка, которую сделал ИИ", "commit/ff0986ea5c739d2097363b716da0dbc9aa72d7e6"),
  review: proof(
    "Ошибка ИИ, которую проверки не заметили",
    "blob/main/docs/ai.md#главное-расхождение-не-тот-текст-сообщения",
  ),
  tests: proof("Ответ ИИ, который тест остановил", "pull/12"),
} as const;
