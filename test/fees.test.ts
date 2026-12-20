import { expect, test } from "vitest";
import { feeBreakdown } from "../src/shared/fees";
test("distinguishes omitted fees from explicit zero and excludes unsupported estimates", () => {
  const r = feeBreakdown({
    gasUsed: "0x5208",
    effectiveGasPrice: "0x2",
    l1Fee: "0x0",
    operatorFeeScalar: "0xff",
  });
  expect(r.knownSubtotalWei).toBe(42000n);
  expect(r.components?.[1].wei).toBe(0n);
  expect(r.components?.[2].wei).toBeNull();
  expect(r.missing).toEqual(["Operator fee"]);
  expect(feeBreakdown(null).available).toBe(false);
  expect(feeBreakdown({}).missing).toHaveLength(3);
});
