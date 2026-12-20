import { z } from "zod";
import { addressInput, hexInput, capability } from "./rpc-support";
import type { Diagnostics } from "./diagnostics";
const quantity = z
  .string()
  .regex(/^0x(?:0|[1-9a-fA-F][0-9a-fA-F]*)$/)
  .max(66);
export const simulationInput = z
  .object({
    to: addressInput,
    from: addressInput.optional(),
    data: hexInput.default("0x"),
    value: quantity.default("0x0"),
    gas: quantity
      .refine((v) => BigInt(v) > 0n && BigInt(v) <= 10000000n)
      .default("0x7a120"),
    maxFeePerGas: quantity.optional(),
    maxPriorityFeePerGas: quantity.default("0x0"),
    mode: z.enum(["execution", "transaction"]).default("execution"),
    blockTag: z
      .enum(["latest", "pending", "safe", "finalized"])
      .default("pending"),
  })
  .strict()
  .superRefine((p, ctx) => {
    if (p.mode === "transaction" && (!p.from || !p.maxFeePerGas))
      ctx.addIssue({
        code: "custom",
        path: ["mode"],
        message:
          "Transaction validation requires a sender and maximum fee per gas",
      });
    if (
      p.maxFeePerGas &&
      BigInt(p.maxPriorityFeePerGas) > BigInt(p.maxFeePerGas)
    )
      ctx.addIssue({
        code: "custom",
        path: ["maxPriorityFeePerGas"],
        message: "Priority fee exceeds the maximum fee",
      });
  });
export async function simulate(d: Diagnostics, input: unknown) {
  const { blockTag, mode, ...call } = simulationInput.parse(input);
  await d.assertNetwork();
  const client = blockTag === "pending" ? d.flash : d.rpc;
  if ((await client.getChainId()) !== 91342) throw new Error("WRONG_CHAIN");
  const validation = mode === "transaction";
  let result: any;
  try {
    result = await capability(client, "eth_simulateV1", [
      {
        blockStateCalls: [{ calls: [call] }],
        traceTransfers: true,
        validation,
      },
      blockTag,
    ]);
  } catch (error) {
    let code: number | undefined;
    for (let e: any = error, n = 0; e && n < 8; e = e.cause, n++)
      if (typeof e.code === "number") code = e.code;
    if (code !== undefined && code <= -38000 && code >= -38099)
      result = {
        available: true,
        method: "eth_simulateV1",
        validationFailed: true,
        error: {
          code,
          message:
            code === -38012
              ? "Maximum fee per gas is below the block base fee."
              : "The simulation was rejected. Check sender funds, gas, fee caps and call data.",
        },
      };
    else throw error;
  }
  return {
    ...result,
    blockTag,
    mode,
    validation,
    source: blockTag === "pending" ? "Flashblocks RPC" : "Sealed RPC",
    note: validation
      ? "Read-only transaction validation, excluding signature and contract-sender checks. It does not guarantee later execution."
      : "Execution-only simulation, similar to eth_call. Transaction funding, nonce and fee validation are skipped. This does not establish that a transaction can be submitted.",
  };
}
