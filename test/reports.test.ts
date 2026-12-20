import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { parseReport } from "../src/shared/reports";
test("imports the recorded report and rejects wrong chain, invalid shape and unsafe properties", () => {
  const text = readFileSync("docs/examples/giwa-diagnostics.json", "utf8");
  expect(parseReport(text).transaction.chainId).toBe(91342);
  expect(() => parseReport(text.replaceAll("91342", "1"))).toThrow("91342");
  expect(() =>
    parseReport(
      '{"generatedBy":"GIWA Builder Console","network":{"chainId":91342},"__proto__":{}}',
    ),
  ).toThrow("Unsafe");
  expect(() => parseReport("x".repeat(1048577))).toThrow("1 MB");
});
