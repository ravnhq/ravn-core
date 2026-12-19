// A pair contributes +1, -1 or 0 to the pass-rate difference. Assume a
// constant conditional mean μ across fresh repeats of the same comparison.
// For S = sum(X - μ), Hoeffding's lemma on [-1, 1] makes
// exp(λS - nλ²/2) a nonnegative supermartingale for each fixed λ.
// Integrating λ against N(0, 1) gives exp(S²/(2(n+1))) / sqrt(n+1).
// Its probability of ever reaching 1/alpha is at most alpha (Ville).
// Inverting that boundary yields a two-sided 95% confidence sequence for
// one comparison, including when the sample size depends on earlier pairs.
const alpha = 0.05;

type PairedEvidence = {
  lower: number;
  upper: number;
  direction: "gain" | "loss" | "uncertain";
};

export function pairedEvidence(
  wins: number,
  losses: number,
  ties: number,
): PairedEvidence {
  const n = wins + losses + ties;

  if (![wins, losses, ties, n].every((x) => Number.isSafeInteger(x) && x >= 0))
    throw new RangeError("Expected nonnegative, safe integer pair counts");

  if (n === 0) return { lower: -1, upper: 1, direction: "uncertain" };

  const delta = (wins - losses) / n;
  const radius = Math.sqrt((n + 1) * (Math.log1p(n) - 2 * Math.log(alpha))) / n;
  const lower = Math.max(-1, delta - radius);
  const upper = Math.min(1, delta + radius);

  return {
    lower,
    upper,
    direction: lower > 0 ? "gain" : upper < 0 ? "loss" : "uncertain",
  };
}

// Recommend additional pairs only. Doubling limits the number of batches
// without exceeding the caller's predeclared total budget.
export function nextPairCount(
  wins: number,
  losses: number,
  ties: number,
  maxPairs: number,
): number {
  if (!Number.isSafeInteger(maxPairs) || maxPairs < 0)
    throw new RangeError("Expected a nonnegative, safe integer pair budget");

  const { direction } = pairedEvidence(wins, losses, ties);
  const n = wins + losses + ties;

  if (direction !== "uncertain" || n >= maxPairs) return 0;

  return Math.min(Math.max(1, n), maxPairs - n);
}
