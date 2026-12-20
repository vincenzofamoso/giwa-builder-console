import { expect, test, vi } from "vitest";
import request from "supertest";
import { createApp } from "../src/server/app";
import { Diagnostics } from "../src/server/diagnostics";
const to = "0x" + "11".repeat(20);
test("simulates only the validated chain and never broadcasts", async () => {
  const rpc = {
    getChainId: async () => 91342,
    request: vi.fn(async (_request: any) => [{ calls: [{ status: "0x1" }] }]),
  };
  const app = createApp(new Diagnostics(rpc, rpc));
  expect(
    (await request(app).post("/api/tools/simulate").send({ to, value: "1" }))
      .status,
  ).toBe(400);
  expect(rpc.request).not.toHaveBeenCalled();
  expect(
    (await request(app).post("/api/tools/simulate").send({ to })).body
      .available,
  ).toBe(true);
  expect(rpc.request.mock.calls[0][0]).toMatchObject({
    method: "eth_simulateV1",
    params: [{ validation: true }, "pending"],
  });
  const wrong = createApp(new Diagnostics(rpc, { getChainId: async () => 1 }));
  expect(
    (await request(wrong).post("/api/tools/simulate").send({ to })).status,
  ).toBe(503);
});
test("bounds and validates JSON bodies", async () => {
  const app = createApp();
  expect(
    (
      await request(app)
        .post("/api/tools/simulate")
        .set("Content-Type", "application/json")
        .send("{bad")
    ).status,
  ).toBe(400);
  expect(
    (
      await request(app)
        .post("/api/tools/simulate")
        .send({ data: "a".repeat(140000) })
    ).status,
  ).toBe(413);
});
