import { expect, test } from "vitest";
import request from "supertest";
import { createApp } from "../src/server/app";
import { Diagnostics } from "../src/server/diagnostics";
import { flattenTrace } from "../src/server/tool-routes";
const hash = "0x" + "11".repeat(32);
test("preserves caught inner failures and bounds recursive traces", () => {
  const result = flattenTrace({
    type: "CALL",
    calls: [{ type: "CALL", error: "execution reverted" }],
  });
  expect(result.rows[1]).toMatchObject({
    parent: 0,
    depth: 1,
    error: "execution reverted",
  });
  expect(
    flattenTrace({ calls: Array.from({ length: 600 }, () => ({})) }).truncated,
  ).toBe(true);
});
test("unsupported differs from upstream failure and invalid hash never calls RPC", async () => {
  let calls = 0;
  let code = -32601;
  const app = createApp(
    new Diagnostics({
      getChainId: async () => 91342,
      request: async () => {
        calls++;
        throw { code };
      },
    }),
  );
  expect((await request(app).get("/api/tools/trace/bad")).status).toBe(400);
  expect(calls).toBe(0);
  expect(
    (await request(app).get("/api/tools/trace/" + hash)).body.available,
  ).toBe(false);
  code = -32000;
  expect((await request(app).get("/api/tools/trace/" + hash)).status).toBe(502);
});
