import { z } from "zod";
import { addressInput, hexInput, capability } from "./rpc-support";
import type { Diagnostics } from "./diagnostics";
export const simulationInput = z
  .object({
    to: addressInput,
    from: addressInput.optional(),
    data: hexInput.default("0x"),
    value: z
      .string()
      .regex(/^0x(?:0|[1-9a-fA-F][0-9a-fA-F]*)$/)
      .max(66)
      .default("0x0"),
    blockTag: z
      .enum(["latest", "pending", "safe", "finalized"])
      .default("pending"),
  })
  .strict();
export async function simulate(d: Diagnostics, input: unknown) {
  const { blockTag, ...call } = simulationInput.parse(input);
  await d.assertNetwork();
  const client = blockTag === "pending" ? d.flash : d.rpc;
  if ((await client.getChainId()) !== 91342) throw new Error("WRONG_CHAIN");
  const result = await capability(client, "eth_simulateV1", [
    {
      blockStateCalls: [{ calls: [call] }],
      traceTransfers: true,
      validation: true,
    },
    blockTag,
  ]);
  return {
    ...result,
    blockTag,
    source: blockTag === "pending" ? "Flashblocks RPC" : "Sealed RPC",
    note: "Simulation is read-only and state-dependent. It does not sign, broadcast, or guarantee later execution.",
  };
}
