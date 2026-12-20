import { expect, test } from "vitest";
import { redactReport, issueDraft } from "../src/shared/redaction";
const options = {
  addresses: true,
  calldata: true,
  logs: true,
  urls: true,
  terms: ["private.example"],
};
test("redacts values and keys without treating transaction hashes as addresses", () => {
  const hash = "0x" + "11".repeat(32),
    address = "0x" + "22".repeat(20);
  const result = redactReport(
    {
      hash,
      from: address,
      calldata: "0x1234",
      logs: [{ secret: "value" }],
      note: "PRIVATE.EXAMPLE https://rpc.example.invalid/key",
      "private.example": "hidden",
    },
    options,
  );
  const serialized = JSON.stringify(result);
  expect(serialized).toContain(hash);
  expect(serialized).not.toContain(address);
  expect(serialized).not.toContain("0x1234");
  expect(serialized).not.toContain("private.example");
  expect(serialized).not.toContain("rpc.example.invalid");
  expect(
    issueDraft(redactReport({ huge: "a".repeat(10000) }, options)).url,
  ).toBeNull();
});
test("private terms are literal strings, not regular expressions", () => {
  const r = redactReport(
    { note: "abXcd ab.cd" },
    { ...options, terms: ["ab.cd"] },
  );
  expect(r.report.note).toBe("abXcd [redacted term]");
});
