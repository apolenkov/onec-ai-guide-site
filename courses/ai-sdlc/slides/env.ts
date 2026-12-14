// Reads environment values the way the build scripts always did: an empty value counts as not set.

/** `value`, or `fallback` when the value is missing or empty. */
export function valueOr(value: string | undefined, fallback: string): string {
  return value === undefined || value === "" ? fallback : value;
}
