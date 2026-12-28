// Kept free of server-framework imports, so scheduled workflows can load it too.
/** Reads every matching row in pages, because one response can be capped. */
export async function readAll<T>(
  read: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: unknown; error: unknown }>,
  message: string,
  max = 3000,
): Promise<T[]> {
  const rows: T[] = [];
  while (rows.length < max) {
    const result = await read(rows.length, Math.min(rows.length + 499, max - 1));
    if (result.error) throw new Error(message);
    const batch = (result.data ?? []) as T[];
    if (!batch.length) break;
    rows.push(...batch);
  }
  return rows;
}
