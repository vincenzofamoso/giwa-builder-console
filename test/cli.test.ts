import { expect, test } from "vitest";
import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const execute = promisify(execFile);
test("real CLI requests read-only routes and enforces strict chain checks", async () => {
  let chainId = 91342,
    requests = 0;
  const server = createServer((req, res) => {
    requests++;
    expect(req.url).toBe("/api/network");
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ chainId, latest: { stale: false } }));
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const port = (server.address() as any).port;
  const run = (args: string[]) =>
    execute(process.execPath, [
      "bin/giwa-console.mjs",
      ...args,
      "--console-url",
      `http://127.0.0.1:${port}/`,
    ]);
  try {
    expect(
      JSON.parse((await run(["network", "--strict"])).stdout).chainId,
    ).toBe(91342);
    chainId = 1;
    await expect(run(["network", "--strict"])).rejects.toMatchObject({
      code: 1,
    });
    await expect(run(["send"])).rejects.toMatchObject({ code: 2 });
    expect(requests).toBe(2);
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
  }
});
