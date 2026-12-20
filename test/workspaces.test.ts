import { expect, test } from "vitest";
import { parseWorkspaces } from "../src/shared/workspaces";
test("validates local libraries before replacing storage", () => {
  const e = {
    id: "123e4567-e89b-42d3-a456-426614174000",
    name: "Token",
    abi: [],
  };
  expect(
    parseWorkspaces(JSON.stringify({ version: 1, entries: [e] })).entries[0]
      .name,
  ).toBe("Token");
  for (const value of [
    { version: 2, entries: [] },
    { version: 1, entries: [e, e] },
    { version: 1, entries: [{ ...e, privateKey: "secret" }] },
  ])
    expect(() => parseWorkspaces(JSON.stringify(value))).toThrow();
  expect(() => parseWorkspaces("x".repeat(262145))).toThrow("256 KB");
});
