import { z } from "zod";
import { addressInput, hashInput, unsupported } from "./rpc-support";
import type { Diagnostics } from "./diagnostics";
const input = z
  .object({ hash: hashInput.optional(), address: addressInput.optional() })
  .strict();
async function capture(fn: () => Promise<any>) {
  try {
    return { available: true, value: await fn() };
  } catch (e: any) {
    return {
      available: false,
      reason: unsupported(e)
        ? "Unsupported method"
        : /NotFoundError$/.test(e?.name || "")
          ? "Not found"
          : "Provider request failed",
    };
  }
}
export async function providerSnapshot(
  client: any,
  label: string,
  p: { hash?: string; address?: string },
) {
  const started = performance.now();
  try {
    const chainId = await client.getChainId();
    if (chainId !== 91342)
      return {
        label,
        available: false,
        chainId,
        reason: "Wrong chain; provider quarantined",
      };
  } catch {
    return { label, available: false, reason: "Chain check failed" };
  }
  const entries: [string, () => Promise<any>][] = [
    [
      "latest",
      async () => {
        const b = await client.getBlock({ blockTag: "latest" });
        return { number: b.number, hash: b.hash, timestamp: b.timestamp };
      },
    ],
    [
      "pending",
      async () => {
        const b = await client.getBlock({ blockTag: "pending" });
        return { number: b.number, hash: b.hash, timestamp: b.timestamp };
      },
    ],
  ];
  if (p.address)
    for (const blockTag of ["latest", "pending"])
      entries.push([
        blockTag + "Nonce",
        () => client.getTransactionCount({ address: p.address, blockTag }),
      ]);
  if (p.hash)
    entries.push([
      "receipt",
      async () => {
        const r = await client.getTransactionReceipt({ hash: p.hash });
        return {
          status: r.status,
          blockNumber: r.blockNumber,
          blockHash: r.blockHash,
          gasUsed: r.gasUsed,
        };
      },
    ]);
  const fields = Object.fromEntries(
    await Promise.all(
      entries.map(async ([key, fn]) => [key, await capture(fn)]),
    ),
  );
  return {
    label,
    available: true,
    chainId: 91342,
    latencyMs: Math.round(performance.now() - started),
    fields,
  };
}
export async function compareProviders(d: Diagnostics, value: unknown) {
  const p = input.parse(value);
  return {
    checkedAt: new Date().toISOString(),
    providers: await Promise.all([
      providerSnapshot(d.rpc, "Sealed RPC", p),
      providerSnapshot(d.flash, "Flashblocks RPC", p),
    ]),
    note: "Different pending and sealed views can be expected. Compare block hashes at equal heights before inferring a disagreement. Provider URLs and credentials are never returned.",
  };
}
