// The real work behind the stages: every link of the walk points into this public repository.
// Its address stands once in scripts/lib/site.ts, every other address grows from it here. No files, no network.

import { EXAMPLE_URL } from "../../../../scripts/lib/site.ts";
import type { Proof } from "./components/walk.ts";

export const REFERENCE = EXAMPLE_URL;
export const PLATFORM_TRIALS = `${REFERENCE}/blob/main/tests/platform/README.md`;

/** A link to the work of one stage: the words on it and the page of the repository it opens. */
const proof = (text: string, path: string): Proof => ({
  text,
  href: `${REFERENCE}/${path}`,
});

/** The proof of each of the seven stages without the AI. */
export const standardProofs = {
  requirements: proof("Просьба и постановка", "blob/main/intent.md"),
  design: proof("Три решения и почему так", "blob/main/docs/adr/README.md"),
  code: proof("Правка целиком", "pull/2/files"),
  review: proof("Правка, которую проверка не пропустила", "pull/12"),
  tests: proof("Все проверки и что они ловят", "blob/main/docs/gates.md"),
  delivery: proof("Готовая версия 1.1.1", "releases/tag/v1.1.1"),
  support: proof("Как нашли ошибку", "issues/4"),
} as const;

/** The proofs of the stages where the AI did the work; on the others the AI took no part. */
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
