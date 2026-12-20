import { expect, test } from "vitest";
import { inspectAllowance } from "../src/server/allowance";
import { Diagnostics } from "../src/server/diagnostics";
test("preserves precision when optional token metadata fails", async () => {
  const rpc = {
    getChainId: async () => 91342,
    getBlockNumber: async () => 100n,
    readContract: async ({ functionName, blockNumber }: any) => {
      expect(blockNumber).toBe(100n);
      if (functionName === "allowance") return 9007199254740993n;
      throw new Error("metadata absent");
    },
  };
  const address = "0x" + "11".repeat(20);
  const r = await inspectAllowance(new Diagnostics(rpc), {
    token: address,
    owner: address,
    spender: address,
  });
  expect(r.allowance).toBe(9007199254740993n);
  expect(r.formatted).toBeNull();
  expect(r.decimals).toBeNull();
});
