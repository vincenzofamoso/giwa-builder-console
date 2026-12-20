import { z } from "zod";
import {
  encodeFunctionData,
  decodeFunctionResult,
  type Abi,
  type AbiFunction,
} from "viem";
import { parseABI } from "../shared/abi";
import { addressInput } from "./rpc-support";
import type { Diagnostics } from "./diagnostics";
const input = z
  .object({
    address: addressInput,
    abi: z.unknown(),
    index: z.number().int().min(0).max(999),
    args: z.array(z.unknown()).max(100).default([]),
    blockTag: z.enum(["latest", "safe", "finalized"]).default("latest"),
  })
  .strict();
export function prepareRead(value: unknown) {
  const p = input.parse(value);
  let abi: Abi;
  try {
    abi = parseABI(p.abi);
  } catch {
    throw new z.ZodError([
      { code: "custom", path: ["abi"], message: "Invalid ABI" },
    ]);
  }
  const f = abi[p.index] as AbiFunction;
  if (
    !f ||
    f.type !== "function" ||
    !["view", "pure"].includes(f.stateMutability)
  )
    throw new z.ZodError([
      {
        code: "custom",
        path: ["index"],
        message: "Select a view or pure function",
      },
    ]);
  try {
    return {
      ...p,
      abi: [f] as Abi,
      functionName: f.name,
      data: encodeFunctionData({
        abi: [f],
        functionName: f.name,
        args: p.args,
      }),
    };
  } catch {
    throw new z.ZodError([
      {
        code: "custom",
        path: ["args"],
        message: "Arguments do not match the selected ABI",
      },
    ]);
  }
}
export async function readContract(d: Diagnostics, value: unknown) {
  const p = prepareRead(value);
  await d.assertNetwork();
  const raw = await d.rpc.request({
    method: "eth_call",
    params: [{ to: p.address, data: p.data }, p.blockTag],
  });
  return {
    address: p.address,
    blockTag: p.blockTag,
    functionName: p.functionName,
    result: decodeFunctionResult({
      abi: p.abi,
      functionName: p.functionName,
      data: raw,
    }),
    raw,
    source: "User-provided ABI",
    note: "ABI compatibility does not establish contract authenticity.",
  };
}
