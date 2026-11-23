import { describe, expect, it } from "vitest";
import {
  exactAccuracy,
  meanAbsoluteError,
  meanSignedError,
  quadraticWeightedKappa,
  standardDeviation,
  bootstrapInterval,
  withinOneAccuracy,
} from "./metrics";

const perfect = [1, 2, 3, 4, 5].map((s) => ({ expected: s, predicted: s }));

describe("agreement metrics", () => {
  it("scores perfect agreement", () => {
    expect(exactAccuracy(perfect)).toBe(1);
    expect(meanAbsoluteError(perfect)).toBe(0);
    expect(quadraticWeightedKappa(perfect)).toBeCloseTo(1);
  });

  it("separates off-by-one from exact matches", () => {
    const pairs = [
      { expected: 3, predicted: 4 },
      { expected: 2, predicted: 2 },
    ];
    expect(exactAccuracy(pairs)).toBe(0.5);
    expect(withinOneAccuracy(pairs)).toBe(1);
    expect(meanSignedError(pairs)).toBe(0.5);
  });

  it("penalises reversed rankings below zero kappa", () => {
    const reversed = [1, 2, 3, 4, 5].map((s) => ({ expected: s, predicted: 6 - s }));
    expect(quadraticWeightedKappa(reversed)).toBeLessThan(0);
  });

  it("brackets the sample mean with a bootstrap interval", () => {
    const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const [low, high] = bootstrapInterval(values, (s) => s.reduce((a, b) => a + b, 0) / s.length);
    expect(low).toBeLessThan(5.5);
    expect(high).toBeGreaterThan(5.5);
  });

  it("computes sample standard deviation", () => {
    expect(standardDeviation([1, 3])).toBeCloseTo(Math.SQRT2);
    expect(standardDeviation([2])).toBe(0);
  });
});
