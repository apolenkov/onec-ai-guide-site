/**
 * Checking the shape of data read from YAML or JSON.
 *
 * The parsers return `any`. A script reads a file, passes it through these functions at once
 * and gets typed values; a wrong shape stops with the file and the key in the message.
 */

export type Dict = Record<string, unknown>;

export function isRecord(value: unknown): value is Dict {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The value as an object; `where` names the file or the key it came from. */
export function asRecord(value: unknown, where: string): Dict {
  if (!isRecord(value)) throw new Error(`${where}: not an object`);
  return value;
}

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

export function numberAt(record: Dict, key: string, where: string): number {
  const value = record[key];
  if (!isFiniteNumber(value)) throw new Error(`${where}: ${key} is not a number`);
  return value;
}

export function stringAt(record: Dict, key: string, where: string): string {
  const value = record[key];
  if (typeof value !== "string") throw new Error(`${where}: ${key} is not a string`);
  return value;
}

export function recordAt(record: Dict, key: string, where: string): Dict {
  return asRecord(record[key], `${where}: ${key}`);
}

export function listAt(record: Dict, key: string, where: string): unknown[] {
  const value = record[key];
  if (!Array.isArray(value)) throw new Error(`${where}: ${key} is not a list`);
  return value;
}

/** One key of a record and the check that reads it: one of the `…At` functions. */
export interface MaybeField<T> {
  record: Dict;
  key: string;
  where: string;
  check: (record: Dict, key: string, where: string) => T;
}

/** A key that may be absent: absent gives `undefined`, a present one must pass `check`. */
export function maybe<T>({ record, key, where, check }: MaybeField<T>): T | undefined {
  return record[key] === undefined ? undefined : check(record, key, where);
}

export function booleanAt(record: Dict, key: string, where: string): boolean {
  const value = record[key];
  if (typeof value !== "boolean") throw new Error(`${where}: ${key} is not true or false`);
  return value;
}

/** A text or `null`: the container of a label, an arrowhead. */
export function textOrNullAt(record: Dict, key: string, where: string): string | null {
  return record[key] === null ? null : stringAt(record, key, where);
}

/** A list of `[x, y]` pairs. */
export function pointsAt(record: Dict, key: string, where: string): [number, number][] {
  return listAt(record, key, where).map((item, index) => {
    const pair: unknown[] = Array.isArray(item) ? item : [];
    const [px, py] = pair;
    if (pair.length !== 2 || !isFiniteNumber(px) || !isFiniteNumber(py))
      throw new Error(`${where}: ${key}[${String(index)}] is not a pair of numbers`);
    return [px, py];
  });
}

/** A number that is already taken out of the record, a list item for example. */
export function asNumber(value: unknown, where: string): number {
  if (!isFiniteNumber(value)) throw new Error(`${where} is not a number`);
  return value;
}

/** A text or a number, such as the label of a chart row. */
export function asTextOrNumber(value: unknown, where: string): string | number {
  if (typeof value === "string") return value;
  if (isFiniteNumber(value)) return value;
  throw new Error(`${where} is not a text or a number`);
}

/** Stops on a key the schema does not know, so a typo or a new field is not dropped silently. */
export function onlyKeys(record: Dict, allowed: string[], where: string): void {
  const stray = Object.keys(record).find((key) => !allowed.includes(key));
  if (stray !== undefined) throw new Error(`${where}: unknown key ${stray}`);
}
