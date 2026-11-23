export interface ScorePair {
  expected: number;
  predicted: number;
}

export function exactAccuracy(pairs: ScorePair[]): number {
  return pairs.filter((p) => p.expected === p.predicted).length / pairs.length;
}

export function withinOneAccuracy(pairs: ScorePair[]): number {
  return pairs.filter((p) => Math.abs(p.expected - p.predicted) <= 1).length / pairs.length;
}

export function meanAbsoluteError(pairs: ScorePair[]): number {
  return pairs.reduce((sum, p) => sum + Math.abs(p.expected - p.predicted), 0) / pairs.length;
}

export function meanSignedError(pairs: ScorePair[]): number {
  return pairs.reduce((sum, p) => sum + (p.predicted - p.expected), 0) / pairs.length;
}

export function quadraticWeightedKappa(pairs: ScorePair[], min = 1, max = 5): number {
  const k = max - min + 1;
  const observed = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  for (const p of pairs) observed[p.expected - min][p.predicted - min] += 1;
  const n = pairs.length;
  const rowTotals = observed.map((row) => row.reduce((a, b) => a + b, 0));
  const colTotals = observed[0].map((_, j) => observed.reduce((sum, row) => sum + row[j], 0));
  let numerator = 0;
  let denominator = 0;
  for (let i = 0; i < k; i++) {
    for (let j = 0; j < k; j++) {
      const weight = ((i - j) * (i - j)) / ((k - 1) * (k - 1));
      numerator += weight * observed[i][j];
      denominator += weight * ((rowTotals[i] * colTotals[j]) / n);
    }
  }
  return denominator === 0 ? 1 : 1 - numerator / denominator;
}

export function bootstrapInterval<T>(
  items: T[],
  statistic: (sample: T[]) => number,
  iterations = 2000,
  seed = 7,
): [number, number] {
  let state = seed;
  const random = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  const stats: number[] = [];
  for (let i = 0; i < iterations; i++) {
    const sample = items.map(() => items[Math.floor(random() * items.length)]);
    stats.push(statistic(sample));
  }
  stats.sort((a, b) => a - b);
  return [stats[Math.floor(iterations * 0.025)], stats[Math.floor(iterations * 0.975)]];
}

export function mean(values: number[]): number {
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function standardDeviation(values: number[]): number {
  if (values.length < 2) return 0;
  const m = mean(values);
  return Math.sqrt(values.reduce((sum, v) => sum + (v - m) ** 2, 0) / (values.length - 1));
}
