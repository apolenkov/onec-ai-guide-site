import assert from "node:assert/strict";
import test from "node:test";

import { valueOr } from "./env.ts";

test("an empty value of the environment counts as not set", () => {
  assert.equal(valueOr(undefined, "fallback"), "fallback");
  assert.equal(valueOr("", "fallback"), "fallback");
  assert.equal(valueOr("set", "fallback"), "set");
});
