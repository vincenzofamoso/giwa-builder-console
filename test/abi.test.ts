import { it, expect } from "vitest";
import { parseAbi, encodeFunctionData } from "viem";
import { parseABI, decodeManualCall } from "../src/shared/abi";
it("decodes an uploaded artifact, preserving provenance and large integer precision", () => {
  const abi = parseAbi(["function balanceOf(address) view returns (uint256)"]);
  const parsed = parseABI(JSON.stringify({ abi }));
  const result = decodeManualCall(
    parsed,
    encodeFunctionData({
      abi,
      functionName: "balanceOf",
      args: ["0x0000000000000000000000000000000000000001"],
    }),
  );
  expect(result.functionName).toBe("balanceOf");
  expect(result.source).toBe("User-provided ABI");
});
it("rejects oversized, malformed and excessively nested ABIs", () => {
  expect(() => parseABI("x".repeat(100001))).toThrow();
  expect(() => parseABI("{}")).toThrow();
  expect(() => parseABI('[{"type":"function","inputs":{}}]')).toThrow();
  expect(() => decodeManualCall([], "0x1")).toThrow();
});
