import { expect, test } from "vitest";
import { healthSummary } from "../src/shared/health";
test("failed samples cannot artificially improve latency averages", () => {
  const r = healthSummary([
    { at: 1, error: "Timeout" },
    { at: 2, value: { browserLatencyMs: 100, latest: { stale: true } } },
    { at: 3, value: { browserLatencyMs: 200, latest: { stale: false } } },
  ]);
  expect(r.meanLatencyMs).toBe(150);
  expect(r.failures).toBe(1);
  expect(r.stale).toBe(1);
  expect(healthSummary([{ at: 1, error: "Timeout" }]).meanLatencyMs).toBeNull();
});
