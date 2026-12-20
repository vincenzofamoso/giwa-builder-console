import { z } from "zod";
import { hashInput } from "./rpc-support";
import type { Diagnostics } from "./diagnostics";
const input = z.object({ hashes: z.array(hashInput).min(1).max(10) }).strict();
export async function inspectBulk(d: Diagnostics, value: unknown) {
  const hashes = [...new Set(input.parse(value).hashes)];
  await d.assertNetwork();
  const results: any[] = new Array(hashes.length);
  let next = 0;
  const worker = async () => {
    while (next < hashes.length) {
      const index = next++;
      try {
        results[index] = {
          hash: hashes[index],
          ok: true,
          transaction: await d.transaction(hashes[index] as `0x${string}`),
        };
      } catch (error: any) {
        if (error?.message === "WRONG_CHAIN") throw error;
        results[index] = {
          hash: hashes[index],
          ok: false,
          error: /NotFoundError$/.test(error?.name || "")
            ? "Transaction not found"
            : "Inspection failed; retry individually",
        };
      }
    }
  };
  await Promise.all([worker(), worker()]);
  return { chainId: 91342, checkedAt: new Date().toISOString(), results };
}
