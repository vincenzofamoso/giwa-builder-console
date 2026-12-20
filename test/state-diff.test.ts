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
