/** Если разметка нарушит порядок, в ошибке будет индекс. */
export function at<T>(list: readonly T[], index: number): T {
  const item = list[index];
  if (item === undefined) throw new Error(`No item at index ${String(index)}`);
  return item;
}
