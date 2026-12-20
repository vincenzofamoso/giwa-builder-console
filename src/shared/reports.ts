import { z } from "zod";
export function parseReport(text: string) {
  if (text.length > 1048576) throw new Error("Report exceeds 1 MB.");
  const report = JSON.parse(text);
  let nodes = 0;
  function walk(v: any, depth: number) {
    if (++nodes > 20000 || depth > 20)
      throw new Error("Report is too complex.");
    if (typeof v === "string" && v.length > 262144)
      throw new Error("Report string is too large.");
    if (v && typeof v === "object")
      for (const key of Object.keys(v)) {
        if (["__proto__", "prototype", "constructor"].includes(key))
          throw new Error("Unsafe report property.");
        walk(v[key], depth + 1);
      }
  }
  walk(report, 0);
  if (
    !report ||
    typeof report !== "object" ||
    Array.isArray(report) ||
    report.generatedBy !== "GIWA Builder Console"
  )
    throw new Error("Use a GIWA Builder Console diagnostic report.");
  if (!report.network && !report.transaction)
    throw new Error("Report contains no diagnostic data.");
  for (const value of [report.network, report.transaction])
    if (
      value &&
      (typeof value !== "object" ||
        Array.isArray(value) ||
        value.chainId !== 91342)
    )
      throw new Error("Report must describe GIWA Sepolia (91342).");
  if (report.transaction) {
    const t = report.transaction;
    if (
      !/^0x[0-9a-fA-F]{64}$/.test(t.hash) ||
      !["pending", "success", "reverted"].includes(t.status) ||
      !["pending", "preconfirmed", "sealed", "safe", "finalized"].includes(
        t.finality,
      ) ||
      !Array.isArray(t.logs) ||
      t.logs.length > 1000
    )
      throw new Error("Invalid transaction report.");
  }
  if (
    report.network &&
    (!report.network.latest ||
      typeof report.network.latest !== "object" ||
      typeof report.network.latest.number !== "string")
  )
    throw new Error("Invalid network report.");
  const address = z.string().regex(/^0x[0-9a-fA-F]{40}$/);
  if (report.transaction)
    z.object({
      from: address,
      to: address.nullable(),
      value: z.string().regex(/^\d+(?:\.\d+)?$/),
      nonce: z.number().int().nonnegative(),
      block: z.string().regex(/^\d+$/).nullable(),
      gasUsed: z.string().regex(/^\d+$/).nullable(),
      executionFee: z.string().nullable(),
      feeNote: z.string(),
      decoded: z.object({ name: z.string() }),
      suggestions: z.array(z.string()),
      calldata: z.string().regex(/^0x(?:[0-9a-fA-F]{2})*$/),
    }).parse(report.transaction);
  if (report.network)
    z.object({
      latencyMs: z.number().nonnegative(),
      latest: z.object({
        number: z.string().regex(/^\d+$/),
        seconds: z.number().nonnegative(),
        stale: z.boolean(),
      }),
      flashblocks: z.object({ available: z.boolean() }),
      warnings: z.array(z.string()),
      nonce: z
        .object({
          sealed: z.number().int(),
          pending: z.number().int(),
          note: z.string(),
        })
        .nullable(),
    }).parse(report.network);
  return report;
}
export const offlineMode = () =>
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).get("offline") === "1";
