import { expect, test } from "vitest";
import {
  cloneImplementation,
  slotAddress,
  inspectProxy,
} from "../src/server/proxy";
import { Diagnostics } from "../src/server/diagnostics";
test("recognizes exact clone runtime and validates padded slot addresses", () => {
  const address = "11".repeat(20);
  expect(
    cloneImplementation(
      "0x363d3d373d3d3d363d73" + address + "5af43d82803e903d91602b57fd5bf3",
    ),
  ).toBe("0x" + address);
  expect(cloneImplementation("0x363d3d373d3d3d363d73" + address)).toBeNull();
  expect(slotAddress("0x" + "0".repeat(64))).toBeNull();
  expect(() => slotAddress("0x1234")).toThrow();
});
test("pins all proxy reads and does not claim unknown code is non-proxy", async () => {
  const tags: string[] = [];
  const rpc = {
    getChainId: async () => 91342,
    getBlockNumber: async () => 99n,
    request: async ({ method, params }: any) => {
      tags.push(params.at(-1));
      return method === "eth_getCode" ? "0x1234" : "0x" + "0".repeat(64);
    },
  };
  const result = await inspectProxy(
    new Diagnostics(rpc),
    "0x" + "11".repeat(20),
  );
  expect(new Set(tags)).toEqual(new Set(["0x63"]));
  expect(result.patterns).toEqual([]);
  expect(result.note).toContain("does not rule out");
});
