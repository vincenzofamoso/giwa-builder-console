import { formatEther } from "viem";
function quantity(value: unknown): bigint | null {
  if (typeof value === "bigint" && value >= 0n) return value;
  if (typeof value === "string" && /^(?:0x[0-9a-fA-F]+|[0-9]+)$/.test(value))
    return BigInt(value);
  return null;
}
export function feeBreakdown(receipt: any) {
  if (!receipt)
    return { available: false, note: "No sealed receipt is available." };
  const gasUsed = quantity(receipt.gasUsed),
    price = quantity(receipt.effectiveGasPrice),
    execution = gasUsed !== null && price !== null ? gasUsed * price : null;
  const l1 = quantity(receipt.l1Fee),
    operator = quantity(receipt.operatorFee);
  const components = [
    { name: "L2 execution", wei: execution },
    { name: "L1 data", wei: l1 },
    { name: "Operator fee", wei: operator },
  ].map((c) => ({
    ...c,
    eth: c.wei === null ? null : formatEther(c.wei),
    availability:
      c.wei === null
        ? "Not exposed by receipt"
        : "Reported or derived from receipt",
  }));
  const knownSubtotal = components.reduce((sum, c) => sum + (c.wei ?? 0n), 0n);
  return {
    available: true,
    gasUsed,
    effectiveGasPrice: price,
    components,
    knownSubtotalWei: knownSubtotal,
    knownSubtotalETH: formatEther(knownSubtotal),
    missing: components.filter((c) => c.wei === null).map((c) => c.name),
    note: "Known subtotal only. Missing fields are not assumed zero or inferred from current fee parameters. Additional chain-specific charges may not be exposed by this provider.",
  };
}
