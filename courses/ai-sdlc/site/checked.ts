/** `list[index]` for an index the markup guarantees; a missing item stops with its index instead of a TypeError later. */
export function at<T>(list: readonly T[], index: number): T {
  const item = list[index];
  if (item === undefined) throw new Error(`No item at index ${String(index)}`);
  return item;
}
