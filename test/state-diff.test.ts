import { expect, test } from "vitest";
import { stateChanges } from "../src/shared/state-diff";
test("keeps omitted state unknown and includes creation and deletion changes", () => {
  const d = stateChanges({
    pre: { a: { balance: "0x1", storage: { x: "0x2" } } },
    post: { b: { balance: "0x3" } },
  });
  expect(d.changes).toContainEqual({
    address: "a",
    field: "balance",
    before: "0x1",
    after: null,
  });
  expect(d.changes).toContainEqual({
    address: "b",
    field: "balance",
    before: null,
    after: "0x3",
  });
  expect(() => stateChanges({})).toThrow("invalid");
});

test("does not mistake omitted unchanged basic fields for balance or code changes", () => {
  const r = stateChanges({
    pre: {
      a: { balance: "0x1", nonce: 1, code: "0x6000", storage: { old: "0x2" } },
    },
    post: { a: { nonce: 2, storage: { fresh: "0x3" } } },
  });
  expect(
    r.changes.some((c) => c.field === "balance" || c.field === "code"),
  ).toBe(false);
  expect(r.changes).toContainEqual({
    address: "a",
    field: "nonce",
    before: 1,
    after: 2,
  });
  expect(r.changes).toContainEqual({
    address: "a",
    field: "storage",
    slot: "old",
    change: "cleared",
    before: "0x2",
    after: null,
  });
  expect(r.changes).toContainEqual({
    address: "a",
    field: "storage",
    slot: "fresh",
    change: "inserted",
    before: null,
    after: "0x3",
  });
});
