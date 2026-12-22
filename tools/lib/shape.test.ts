// Tests of shape.ts: the readers of YAML and JSON data stop on a wrong shape and name the place.
import assert from "node:assert/strict";
import test from "node:test";

import { asRecord, isRecord, stringAt } from "./shape.ts";

test("only a plain object is a record", () => {
  assert.equal(isRecord({}), true);
  assert.equal(isRecord([]), false);
  assert.equal(isRecord(null), false);
  assert.equal(isRecord("text"), false);
});

test("a value of the wrong shape stops with the place and the key", () => {
  const data = asRecord({ n: 2, s: "x" }, "sizing.yaml");
  assert.equal(stringAt(data, "s", "sizing.yaml"), "x");
  assert.throws(() => asRecord([], "sizing.yaml"), /^Error: sizing.yaml: not an object$/);
  assert.throws(
    () => stringAt(data, "n", "sizing.yaml"),
    /^Error: sizing.yaml: n is not a string$/,
  );
  assert.throws(() => stringAt(data, "missing", "sizing.yaml"), /missing is not a string/);
});
