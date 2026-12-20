import { expect, test } from "vitest";
import { inspectBulk } from "../src/server/bulk";
test("limits concurrency, deduplicates, retains order and per-row errors", async () => {
  let active = 0,
    max = 0,
    calls = 0;
  const hashes = [1, 2, 3].map((n) => "0x" + n.toString().repeat(64));
  const d = {
    assertNetwork: async () => {},
    transaction: async (hash: string) => {
      calls++;
      active++;
      max = Math.max(active, max);
      await new Promise((r) => setTimeout(r, 10));
      active--;
      if (hash === hashes[1]) throw new Error("private RPC detail");
      return { hash, status: "success" };
    },
  } as any;
  const r = await inspectBulk(d, { hashes: [...hashes, hashes[0]] });
  expect(max).toBe(2);
  expect(calls).toBe(3);
  expect(r.results.map((x) => x.hash)).toEqual(hashes);
  expect(r.results[1].ok).toBe(false);
  expect(JSON.stringify(r)).not.toContain("private RPC detail");
});
