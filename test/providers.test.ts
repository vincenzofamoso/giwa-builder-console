import { expect, test, vi } from "vitest";
import { providerSnapshot } from "../src/server/providers";
test("quarantines wrong-chain providers before accessing transaction data", async () => {
  const getBlock = vi.fn();
  const result = await providerSnapshot(
    { getChainId: async () => 1, getBlock },
    "Test",
    {},
  );
  expect(result.available).toBe(false);
  expect(getBlock).not.toHaveBeenCalled();
  expect(result.reason).toContain("quarantined");
});
test("keeps independent pending observations and sanitizes provider errors", async () => {
  const r = await providerSnapshot(
    {
      getChainId: async () => 91342,
      getBlock: async ({ blockTag }: any) => {
        if (blockTag === "pending")
          throw new Error("https://rpc.example.invalid/private-key");
        return { number: 100n, hash: "0xaa", timestamp: 1n };
      },
    },
    "Test",
    {},
  );
  expect(r.fields?.latest.available).toBe(true);
  expect(r.fields?.pending.reason).toBe("Provider request failed");
  expect(
    JSON.stringify(r, (_, v) => (typeof v === "bigint" ? v.toString() : v)),
  ).not.toContain("private-key");
});
