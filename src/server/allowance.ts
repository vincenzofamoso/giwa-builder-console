import { z } from "zod";
import { parseAbi, formatUnits, maxUint256 } from "viem";
import { addressInput } from "./rpc-support";
import type { Diagnostics } from "./diagnostics";
const erc20 = parseAbi([
  "function allowance(address owner,address spender) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
]);
const input = z
  .object({ token: addressInput, owner: addressInput, spender: addressInput })
  .strict();
export async function inspectAllowance(d: Diagnostics, value: unknown) {
  const p = input.parse(value);
  await d.assertNetwork();
  const blockNumber = await d.rpc.getBlockNumber();
  const read = (functionName: string, args?: unknown[]) =>
    d.rpc.readContract({
      address: p.token,
      abi: erc20,
      functionName,
      args,
      blockNumber,
    });
  const allowance = BigInt(await read("allowance", [p.owner, p.spender]));
  const [decimals, symbol] = await Promise.allSettled([
    read("decimals"),
    read("symbol"),
  ]);
  const units =
    decimals.status === "fulfilled" &&
    Number.isInteger(Number(decimals.value)) &&
    Number(decimals.value) >= 0 &&
    Number(decimals.value) <= 255
      ? Number(decimals.value)
      : null;
  return {
    ...p,
    blockNumber,
    allowance,
    formatted: units === null ? null : formatUnits(allowance, units),
    decimals: units,
    symbol:
      symbol.status === "fulfilled" && typeof symbol.value === "string"
        ? symbol.value.slice(0, 120)
        : null,
    isMaximum: allowance === maxUint256,
    note: "Read-only allowance for this token, owner and spender. Token metadata is untrusted. This does not assess spender safety or enumerate other approvals.",
  };
}
