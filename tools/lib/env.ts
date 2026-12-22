/** `value`, or `fallback` when the value is missing or empty. */
export function valueOr(value: string | undefined, fallback: string): string {
  return value === undefined || value === "" ? fallback : value;
}
