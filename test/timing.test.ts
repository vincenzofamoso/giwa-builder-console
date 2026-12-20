import { expect, test } from "vitest";
import { observedTiming } from "../src/shared/timing";
test("never invents missed stages or measures across reorganizations", () => {
  expect(
    observedTiming([{ at: 100, value: { finality: "sealed" } }])
      .preconfirmedToSealedMs,
  ).toBeNull();
  const samples = [
    { at: 100, value: { finality: "preconfirmed", blockHash: "a" } },
    { at: 5200, value: { finality: "sealed", blockHash: "a" } },
  ];
  expect(observedTiming(samples).preconfirmedToSealedMs).toBe(5100);
  expect(
    observedTiming([...samples, { at: 5300, value: { finality: "pending" } }])
      .preconfirmedToSealedMs,
  ).toBeNull();
});
