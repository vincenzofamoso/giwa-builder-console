import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { compareReports } from "../src/shared/report-diff";
import { parseReport } from "../src/shared/reports";
test("compares escaped paths and distinguishes missing from null", () => {
  const r = compareReports(
    { "a/b": null, "~": [] },
    { "~": [], checkedAt: "later" },
    true,
  );
  expect(r.changes).toEqual([
    {
      path: "/a~1b",
      before: { present: true, value: null },
      after: { present: false },
    },
  ]);
});
test("rejects imported objects that would crash the inspector", () => {
  const r = JSON.parse(
    readFileSync("docs/examples/giwa-diagnostics.json", "utf8"),
  );
  r.transaction.decoded.name = { html: "bad" };
  expect(() => parseReport(JSON.stringify(r))).toThrow();
});
