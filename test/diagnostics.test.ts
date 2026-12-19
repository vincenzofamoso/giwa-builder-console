import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import {
  classifyFinality,
  freshness,
  decodeCall,
  decodeRevert,
  Diagnostics,
} from "../src/server/diagnostics";
import { createApp } from "../src/server/app";
import { encodeFunctionData, encodeErrorResult, parseAbi } from "viem";
describe("transaction diagnostics", () => {
  it("separates pending, sealed, safe and finalized without inventing unavailable heads", () => {
    const heads = { latest: 100n, safe: 90n, finalized: 80n };
    expect(
      [null, 101n, 100n, 90n, 80n].map((n) => classifyFinality(n, heads)),
    ).toEqual(["pending", "preconfirmed", "sealed", "safe", "finalized"]);
    expect(classifyFinality(50n, { latest: 100n })).toBe("sealed");
  });
  it("identifies stale blocks and decodes only matching ABI", () => {
    expect(freshness(1000n, 1040000)).toEqual({ seconds: 40, stale: true });
    const abi = parseAbi(["function transfer(address,uint256)"]);
    const data = encodeFunctionData({
      abi,
      functionName: "transfer",
      args: ["0x0000000000000000000000000000000000000001", 42n],
    });
    expect(decodeCall(data, abi).name).toBe("transfer");
    expect(decodeCall(data).name).toBe("Unknown contract call");
    expect(
      decodeRevert(
        encodeErrorResult({
          abi: parseAbi(["error Error(string)"]),
          errorName: "Error",
          args: ["allowance"],
        }),
      )?.name,
    ).toBe("Error");
  });
  it("rejects invalid input without RPC work or allowing user-selected endpoints", async () => {
    const mock = { transaction: vi.fn(), network: vi.fn() } as any;
    expect(
      (await request(createApp(mock)).get("/api/transactions/not-a-hash"))
        .status,
    ).toBe(400);
    expect(mock.transaction).not.toHaveBeenCalled();
  });
  it("fails closed on an RPC configured for another chain", async () => {
    const d = new Diagnostics({ getChainId: async () => 1 });
    const response = await request(createApp(d)).get("/api/network");
    expect(response.status).toBe(503);
    expect(response.body.error).toContain("not GIWA Sepolia");
  });
  it("reports missing optional heads as unavailable and isolates a wrong Flashblocks chain", async () => {
    const d = new Diagnostics(
      {
        getChainId: async () => 91342,
        getBlock: async ({ blockTag }: any) => {
          if (blockTag === "latest")
            return {
              number: 100n,
              timestamp: BigInt(Math.floor(Date.now() / 1000)),
              hash: "0xab",
            };
          throw new Error("unsupported");
        },
      },
      { getChainId: async () => 1, getBlock: async () => ({ number: 200n }) },
    );
    const r = await d.network();
    expect(r.safe).toBeNull();
    expect(r.flashblocks.available).toBe(false);
    expect(r.warnings).toHaveLength(3);
  });
});

it("keeps a Flashblocks receipt speculative even when a sealed head has advanced", async () => {
  const hash = ("0x" + "12".repeat(32)) as `0x${string}`;
  const tx = {
    from: "0x0000000000000000000000000000000000000001",
    to: null,
    input: "0x00",
    value: 0n,
    nonce: 1,
    gas: 21000n,
  };
  const missing = Object.assign(new Error("missing"), {
    name: "TransactionReceiptNotFoundError",
  });
  const d = new Diagnostics(
    {
      getChainId: async () => 91342,
      getTransaction: async () => tx,
      getTransactionReceipt: async () => {
        throw missing;
      },
      getBlockNumber: async () => 101n,
      getBlock: async () => ({ number: 100n }),
    },
    {
      getChainId: async () => 91342,
      getTransactionReceipt: async () => ({
        status: "success",
        blockNumber: 100n,
        gasUsed: 20000n,
        effectiveGasPrice: 1n,
        logs: [],
      }),
    },
  );
  const result = await d.transaction(hash);
  expect(result.finality).toBe("preconfirmed");
  expect(result.receiptSource).toBe("Flashblocks RPC");
  expect(result.decoded.name).toBe("Contract deployment");
});
