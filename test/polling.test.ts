import { expect, test, vi } from "vitest";
import { Poller, timeline } from "../src/shared/polling";
test("polling does not overlap, cancels results after stop and stops at finality", async () => {
  vi.useFakeTimers();
  let resolve!: (v: any) => void;
  const receive = vi.fn(),
    done = vi.fn();
  const fetcher = vi.fn(
    () =>
      new Promise((r) => {
        resolve = r;
      }),
  );
  const p = new Poller(fetcher, receive, done, () => false, 100, 1000);
  p.start();
  await vi.advanceTimersByTimeAsync(500);
  expect(fetcher).toHaveBeenCalledTimes(1);
  p.stop();
  resolve({ finality: "sealed" });
  await Promise.resolve();
  expect(receive).not.toHaveBeenCalled();
  const final = new Poller(
    async () => ({ finality: "finalized" }),
    receive,
    done,
  );
  final.start();
  await Promise.resolve();
  expect(done).toHaveBeenCalledOnce();
  vi.useRealTimers();
});
test("timeline preserves missed stages and flags finality regressions", () => {
  const rows = timeline([
    { at: 1, value: { finality: "sealed", blockHash: "a" } },
    { at: 2, value: { finality: "sealed", blockHash: "a" } },
    { at: 3, value: { finality: "pending" } },
  ]);
  expect(rows).toHaveLength(2);
  expect(rows[0].stage).toBe("sealed");
  expect(rows[1].reorgSuspected).toBe(true);
});
