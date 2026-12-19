import assert from "node:assert/strict";
import { test } from "node:test";
import { nextPairCount, pairedEvidence } from "../../evals/statistics.ts";

test("empty and three-repeat screens cannot establish a direction", () => {
  assert.deepEqual(pairedEvidence(0, 0, 0), {
    lower: -1,
    upper: 1,
    direction: "uncertain",
  });
  const screen = pairedEvidence(3, 0, 0);
  assert.equal(screen.direction, "uncertain");
  assert.ok(screen.lower < 0);
  assert.equal(screen.upper, 1);
});

test("ties count in the denominator and swapping arms reverses the evidence", () => {
  const gain = pairedEvidence(85, 5, 10);
  const loss = pairedEvidence(5, 85, 10);
  assert.equal(gain.direction, "gain");
  assert.equal(loss.direction, "loss");
  assert.equal(gain.upper, 1);
  assert.equal(loss.lower, -gain.upper);
  assert.equal(loss.upper, -gain.lower);
  assert.ok(gain.lower > 0.47 && gain.lower < 0.48);
  assert.equal(pairedEvidence(85, 5, 1000).direction, "uncertain");
});

test("an adaptive batch doubles the sample until resolution or budget", () => {
  assert.equal(nextPairCount(0, 0, 0, 20), 1);
  assert.equal(nextPairCount(3, 0, 0, 20), 3);
  assert.equal(nextPairCount(7, 6, 2, 20), 5);
  assert.equal(nextPairCount(7, 6, 7, 20), 0);
  assert.equal(nextPairCount(0, 0, 30, 20), 0);
  assert.equal(nextPairCount(16, 0, 0, 20), 0);
  assert.equal(nextPairCount(0, 16, 0, 20), 0);
});

test("invalid counts cannot generate a sample recommendation", () => {
  for (const bad of [-1, 0.5, NaN, Infinity]) {
    assert.throws(() => pairedEvidence(0, bad, 0), RangeError);
    assert.throws(() => nextPairCount(1, 1, 0, bad), RangeError);
  }

  assert.throws(
    () => pairedEvidence(Number.MAX_SAFE_INTEGER, 1, 0),
    RangeError,
  );
});
