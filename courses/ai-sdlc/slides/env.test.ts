// Tests of valueOr: an empty environment value falls back like a missing one.
import assert from "node:assert/strict";
import test from "node:test";

import { valueOr } from "./env.ts";

test("пустое значение окружения считается незаданным", () => {
  assert.equal(valueOr(undefined, "запасное"), "запасное");
  assert.equal(valueOr("", "запасное"), "запасное");
  assert.equal(valueOr("заданное", "запасное"), "заданное");
});
