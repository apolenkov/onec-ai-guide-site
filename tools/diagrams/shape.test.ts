// Tests of shape.ts: the readers of YAML and JSON data stop on a wrong shape and name the place.
import assert from "node:assert/strict";
import test from "node:test";

import {
  asNumber,
  asRecord,
  asTextOrNumber,
  booleanAt,
  isRecord,
  listAt,
  maybe,
  numberAt,
  onlyKeys,
  pointsAt,
  recordAt,
  stringAt,
  textOrNullAt,
} from "./shape.ts";

test("only a plain object is a record", () => {
  assert.equal(isRecord({}), true);
  assert.equal(isRecord([]), false);
  assert.equal(isRecord(null), false);
  assert.equal(isRecord("text"), false);
});

test("a value of the wrong shape stops with the place and the key", () => {
  const data = asRecord({ n: 2, s: "x", o: { k: 1 }, l: [1, 2], bad: Number.NaN }, "sizing.yaml");
  assert.equal(numberAt(data, "n", "sizing.yaml"), 2);
  assert.equal(stringAt(data, "s", "sizing.yaml"), "x");
  assert.deepEqual(recordAt(data, "o", "sizing.yaml"), { k: 1 });
  assert.deepEqual(listAt(data, "l", "sizing.yaml"), [1, 2]);
  assert.throws(() => asRecord([], "sizing.yaml"), /^Error: sizing.yaml: not an object$/);
  assert.throws(() => numberAt(data, "s", "sizing.yaml"), /sizing.yaml: s is not a number/);
  assert.throws(() => numberAt(data, "bad", "sizing.yaml"), /bad is not a number/);
  assert.throws(() => stringAt(data, "n", "sizing.yaml"), /n is not a string/);
  assert.throws(() => recordAt(data, "l", "sizing.yaml"), /sizing.yaml: l: not an object/);
  assert.throws(() => listAt(data, "o", "sizing.yaml"), /o is not a list/);
  assert.throws(() => numberAt(data, "missing", "sizing.yaml"), /missing is not a number/);
});

test("an absent key gives undefined, a present one must pass the check", () => {
  const data = asRecord({ n: 2, s: "x", none: null }, "f.yaml");
  assert.equal(maybe({ record: data, key: "n", where: "f.yaml", check: numberAt }), 2);
  assert.equal(
    maybe({ record: data, key: "missing", where: "f.yaml", check: numberAt }),
    undefined,
  );
  assert.throws(
    () => maybe({ record: data, key: "s", where: "f.yaml", check: numberAt }),
    /^Error: f.yaml: s is not a number$/,
  );
  assert.throws(
    () => maybe({ record: data, key: "none", where: "f.yaml", check: stringAt }),
    /f.yaml: none is not a string/,
  );
});

test("true or false and a text or null are told apart from the rest", () => {
  const data = asRecord({ yes: true, no: false, s: "x", none: null, n: 0 }, "f");
  assert.equal(booleanAt(data, "yes", "f"), true);
  assert.equal(booleanAt(data, "no", "f"), false);
  assert.throws(() => booleanAt(data, "n", "f"), /^Error: f: n is not true or false$/);
  assert.equal(textOrNullAt(data, "s", "f"), "x");
  assert.equal(textOrNullAt(data, "none", "f"), null);
  assert.throws(() => textOrNullAt(data, "n", "f"), /^Error: f: n is not a string$/);
  assert.throws(() => textOrNullAt(data, "missing", "f"), /missing is not a string/);
});

test("a list of points is a list of pairs of numbers", () => {
  const data = asRecord(
    {
      line: [
        [0, 0],
        [1.5, -2],
      ],
      empty: [],
      short: [[0, 0], [1]],
      text: [[0, "1"]],
      item: [[0, 0], 5],
      notList: "x",
    },
    "f",
  );
  assert.deepEqual(pointsAt(data, "line", "f"), [
    [0, 0],
    [1.5, -2],
  ]);
  assert.deepEqual(pointsAt(data, "empty", "f"), []);
  assert.throws(
    () => pointsAt(data, "short", "f"),
    /^Error: f: short\[1\] is not a pair of numbers$/,
  );
  assert.throws(() => pointsAt(data, "text", "f"), /text\[0\] is not a pair of numbers/);
  assert.throws(() => pointsAt(data, "item", "f"), /item\[1\] is not a pair of numbers/);
  assert.throws(() => pointsAt(data, "notList", "f"), /notList is not a list/);
});

test("a point pair has exactly two finite numbers", () => {
  const data = asRecord(
    { extra: [[0, 0, 1]], nan: [[Number.NaN, 0]], infinite: [[0, Number.POSITIVE_INFINITY]] },
    "f",
  );
  assert.throws(() => pointsAt(data, "extra", "f"), /extra\[0\] is not a pair of numbers/);
  assert.throws(() => pointsAt(data, "nan", "f"), /nan\[0\] is not a pair of numbers/);
  assert.throws(() => pointsAt(data, "infinite", "f"), /infinite\[0\] is not a pair of numbers/);
});

test("a value taken out of a record is checked with the place that names it", () => {
  assert.equal(asNumber(3, "rows[0][1]"), 3);
  assert.throws(() => asNumber("3", "rows[0][1]"), /^Error: rows\[0\]\[1\] is not a number$/);
  assert.throws(() => asNumber(Number.NaN, "x"), /^Error: x is not a number$/);
  assert.equal(asTextOrNumber("a", "x"), "a");
  assert.equal(asTextOrNumber(2026, "x"), 2026);
  assert.throws(
    () => asTextOrNumber(null, "rows[0][0]"),
    /^Error: rows\[0\]\[0\] is not a text or a number$/,
  );
  assert.throws(() => asTextOrNumber(Number.NaN, "x"), /^Error: x is not a text or a number$/);
  assert.throws(
    () => asTextOrNumber(Number.POSITIVE_INFINITY, "x"),
    /^Error: x is not a text or a number$/,
  );
});

test("a key the schema does not know stops with its name", () => {
  const data = asRecord({ what: "x", slide: 1, typo: 2 }, "f");
  onlyKeys(data, ["what", "slide", "typo"], "f");
  assert.throws(() => {
    onlyKeys(data, ["what", "slide"], "f: numbers.deals");
  }, /^Error: f: numbers\.deals: unknown key typo$/);
  onlyKeys({}, [], "f");
});
