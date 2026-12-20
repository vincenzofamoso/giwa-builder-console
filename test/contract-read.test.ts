import { expect, test } from "vitest";
import { parseAbi, decodeFunctionData } from "viem";
import { prepareRead } from "../src/server/contract-read";
const address = "0x" + "11".repeat(20);
test("rejects mutating ABI entries and resolves overloaded read signatures explicitly", () => {
  const abi = parseAbi([
    "function x(uint256 a) view returns (uint256)",
    "function x(address a) view returns (address)",
    "function change(uint256 a)",
  ]);
  expect(() => prepareRead({ address, abi, index: 2, args: ["1"] })).toThrow();
  const p = prepareRead({ address, abi, index: 0, args: ["9007199254740993"] });
  expect(decodeFunctionData({ abi: p.abi, data: p.data }).args).toEqual([
    9007199254740993n,
  ]);
  expect(() =>
    prepareRead({ address, abi, index: 0, args: ["bad"] }),
  ).toThrow();
});
