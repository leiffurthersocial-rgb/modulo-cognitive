/** About `count` round tick values that lie inside [low, high]. */
export function ticks(low: number, high: number, count: number): number[] {
  const rough = (high - low) / count;
  if (!(rough > 0)) return [low];
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough)!;
  const result: number[] = [];
  for (let i = Math.ceil(low / step); i * step <= high + step * 1e-9; i += 1) result.push(i * step);
  return result;
}

export interface Bin {
  start: number;
  values: number[];
}

/** Equal bins on round edges, wide enough that no more than `maxBins` are needed. */
export function binValues(values: readonly number[], maxBins: number): { size: number; bins: Bin[] } {
  const low = Math.min(...values);
  const high = Math.max(...values);
  for (const size of [5, 10, 20, 50, 100, 200, 500, 1000]) {
    const first = Math.floor(low / size);
    const count = Math.floor(high / size) - first + 1;
    if (count > maxBins && size !== 1000) continue;
    const bins = Array.from({ length: count }, (_, i): Bin => ({ start: (first + i) * size, values: [] }));
    for (const value of values) bins[Math.floor(value / size) - first]!.values.push(value);
    return { size, bins };
  }
  return { size: 1000, bins: [] };
}
