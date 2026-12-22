/**
 * Checking the shape of data read from YAML or JSON.
 *
 * The parsers return `any`. A script reads a file, passes it through these functions at once
 * and gets typed values; a wrong shape stops with the file and the key in the message.
 */

type Dict = Record<string, unknown>;

export function isRecord(value: unknown): value is Dict {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The value as an object; `where` names the file or the key it came from. */
export function asRecord(value: unknown, where: string): Dict {
  if (!isRecord(value)) throw new Error(`${where}: not an object`);
  return value;
}

export function stringAt(record: Dict, key: string, where: string): string {
  const value = record[key];
  if (typeof value !== "string") throw new Error(`${where}: ${key} is not a string`);
  return value;
}
