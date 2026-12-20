import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium, expect } from "@playwright/test";
import {
  parseAbi,
  encodeFunctionData,
  encodeAbiParameters,
  encodeEventTopics,
} from "viem";
import { createApp } from "../../src/server/app";
import { Diagnostics } from "../../src/server/diagnostics";
import { schemas } from "../../src/server/dojang";
const recorded = JSON.parse(
  readFileSync("docs/examples/giwa-diagnostics.json", "utf8"),
);
const hash = recorded.transaction.hash,
  address = ("0x" + "11".repeat(20)) as `0x${string}`,
  other = ("0x" + "22".repeat(20)) as `0x${string}`;
const abi = parseAbi([
  "function balanceOf(address owner) view returns (uint256)",
  "event Transfer(address indexed from,address indexed to,uint256 value)",
]);
const calldata = encodeFunctionData({
  abi,
  functionName: "balanceOf",
  args: [address],
});
const log = {
  address,
  topics: encodeEventTopics({
    abi,
    eventName: "Transfer",
    args: { from: address, to: other },
  }),
  data: encodeAbiParameters([{ type: "uint256" }], [42n]),
};
const word = encodeAbiParameters([{ type: "uint256" }], [42n]);
const rpc: any = {
  getChainId: async () => 91342,
  getBlockNumber: async () => 100n,
  getBlock: async () => ({
    number: 100n,
    timestamp: BigInt(Math.floor(Date.now() / 1000)),
    hash: "0x" + "44".repeat(32),
    transactions: [hash],
  }),
  getTransactionCount: async () => 1,
  getTransaction: async () => ({
    from: address,
    to: other,
    input: calldata,
    value: 0n,
    nonce: 1,
    gas: 100000n,
    gasPrice: 1n,
  }),
  getTransactionReceipt: async () => ({
    status: "success",
    blockNumber: 100n,
    blockHash: "0x" + "44".repeat(32),
    gasUsed: 21000n,
    effectiveGasPrice: 1n,
    logs: [log],
  }),
  readContract: async ({ functionName }: any) =>
    functionName === "allowance"
      ? 42n
      : functionName === "decimals"
        ? 18
        : functionName === "symbol"
          ? "TEST"
          : functionName === "getAttestation"
            ? {
                uid: hash,
                schema: schemas.address,
                time: 1n,
                expirationTime: 0n,
                revocationTime: 0n,
                recipient: address,
                attester: other,
                revocable: true,
                data: encodeAbiParameters([{ type: "bool" }], [true]),
              }
            : { schema: "bool isVerified" },
  request: async ({ method, params }: any) => {
    switch (method) {
      case "debug_traceTransaction":
        return params[1].tracer === "callTracer"
          ? {
              type: "CALL",
              to: other,
              gasUsed: "0x5208",
              calls: [
                { type: "CALL", to: address, error: "execution reverted" },
              ],
            }
          : {
              pre: { [address]: { balance: "0x2" } },
              post: { [address]: { balance: "0x1" } },
            };
      case "eth_simulateV1":
        return [{ calls: [{ status: "0x1", gasUsed: "0x5208" }] }];
      case "eth_call":
        return word;
      case "eth_getCode":
        return "0x6000";
      case "eth_getStorageAt":
        return "0x" + "0".repeat(64);
      case "eth_getTransactionReceipt":
        return { gasUsed: "0x5208", effectiveGasPrice: "0x1", l1Fee: "0x0" };
      default:
        throw { code: -32601 };
    }
  },
};
const app = createApp(
  new Diagnostics(
    rpc,
    rpc,
    (async () => new Response(JSON.stringify({ abi }))) as typeof fetch,
  ),
);
const server = app.listen(0, "127.0.0.1");
await new Promise<void>((r) => server.once("listening", r));
const port = (server.address() as any).port,
  base = `http://127.0.0.1:${port}/`;
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
});
const artifacts =
  process.env.SMOKE_ARTIFACT_DIR || path.join(tmpdir(), "giwa-console-smoke");
mkdirSync(artifacts, { recursive: true });
const errors: string[] = [];
const checked: string[] = [];
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    extraHTTPHeaders: { "X-Forwarded-For": "192.0.2.101" },
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base);
  await page.locator("#hash").fill(hash);
  await page
    .getByRole("button", { name: "Inspect transaction", exact: true })
    .click();
  await expect(page.locator(".result-grid")).toContainText(address);
  const tools = page.locator("#tools"),
    select = tools.getByLabel("Choose a tool");
  assert.equal(await select.locator("option").count(), 20);
  async function choose(id: string) {
    await select.selectOption(id);
    checked.push(id);
  }
  async function contains(text: string) {
    await expect(tools.locator(".tool-result").first()).toContainText(text);
  }
  await choose("abi");
  await tools.getByLabel("ABI JSON", { exact: true }).fill(JSON.stringify(abi));
  await tools.getByRole("button", { name: "Load ABI", exact: true }).click();
  await contains("loaded");
  await tools.getByRole("button", { name: "Decode calldata" }).click();
  await contains("balanceOf");
  await choose("events");
  await contains("Transfer");
  await choose("trace");
  await tools.getByRole("button", { name: "Trace calls" }).click();
  await contains("execution reverted");
  await expect(tools.locator("tbody tr")).toHaveCount(2);
  await choose("simulate");
  await tools.getByRole("button", { name: "Simulate call" }).click();
  await contains("eth_simulateV1");
  await choose("state");
  await tools.getByRole("button", { name: "Inspect state changes" }).click();
  await contains("balance");
  await choose("read");
  await tools.getByLabel("Read function").selectOption("0");
  await tools
    .getByLabel("Arguments (JSON array)")
    .fill(JSON.stringify([address]));
  await tools
    .getByRole("button", { name: "Read contract", exact: true })
    .click();
  await contains("42");
  await choose("proxy");
  await tools.getByRole("button", { name: "Inspect proxy" }).click();
  await contains("adminSlot");
  await choose("allowance");
  await tools.getByLabel("Spender address").fill(address);
  await tools.getByRole("button", { name: "Check allowance" }).click();
  await contains("42");
  await choose("fees");
  await tools.getByRole("button", { name: "Inspect fees" }).click();
  await contains("Known subtotal only");
  await choose("timeline");
  await tools.getByRole("button", { name: "Start timeline" }).click();
  await contains("finalized");
  await expect(tools.getByRole("status")).toContainText("Stopped");
  await choose("timing");
  await tools.getByRole("button", { name: "Measure timing" }).click();
  await expect(tools.getByRole("status")).toContainText("1 observations");
  await tools.getByRole("button", { name: "Save measurement" }).click();
  await expect(tools.locator(".tool-result").last()).toContainText(hash);
  await choose("providers");
  await tools.getByRole("button", { name: "Compare RPC providers" }).click();
  await contains("Flashblocks RPC");
  await choose("health");
  await tools.getByRole("button", { name: "Start health history" }).click();
  await contains('"observations": 1');
  await tools.getByRole("button", { name: "Stop health history" }).click();
  await choose("bulk");
  await tools.getByRole("button", { name: "Inspect batch" }).click();
  await expect(tools.locator("tbody tr")).toHaveCount(1);
  const batchDownload = page.waitForEvent("download");
  await tools.getByRole("button", { name: "Export batch report" }).click();
  assert.equal(
    (await batchDownload).suggestedFilename(),
    "giwa-batch-report.json",
  );
  await choose("workspaces");
  await tools.getByLabel("Workspace name").fill("Smoke token");
  await tools
    .getByRole("button", { name: "Save workspace", exact: true })
    .click();
  await expect(tools.getByRole("status")).toContainText("Saved");
  await tools.getByRole("button", { name: "Load", exact: true }).click();
  await expect(tools.getByRole("status")).toContainText("No RPC");
  const savedLibrary = await page.evaluate(() =>
    localStorage.getItem("giwa-console-workspaces-v1"),
  );
  await page.evaluate(() =>
    localStorage.setItem("giwa-console-workspaces-v1", "{broken"),
  );
  await select.selectOption("abi");
  await select.selectOption("workspaces");
  await expect(
    tools.getByRole("button", { name: "Save workspace", exact: true }),
  ).toBeDisabled();
  assert.equal(
    await page.evaluate(() =>
      localStorage.getItem("giwa-console-workspaces-v1"),
    ),
    "{broken",
  );
  await tools
    .getByLabel("Import library (replaces saved workspaces)")
    .setInputFiles({
      name: "valid-library.json",
      mimeType: "application/json",
      buffer: Buffer.from(savedLibrary!),
    });
  await expect(
    tools.getByRole("button", { name: "Save workspace", exact: true }),
  ).toBeEnabled();
  await choose("offline");
  await tools.getByLabel("Or paste report JSON").fill(JSON.stringify(recorded));
  await tools.getByRole("button", { name: "Open report locally" }).click();
  await contains(hash);
  await choose("compare");
  await tools.getByLabel("Before report JSON").fill(JSON.stringify(recorded));
  const after = structuredClone(recorded);
  after.transaction.finality = "finalized";
  await tools.getByLabel("After report JSON").fill(JSON.stringify(after));
  await tools.getByRole("button", { name: "Compare reports" }).click();
  await contains("/transaction/finality");
  await choose("redact");
  await tools.getByRole("button", { name: "Build sanitized preview" }).click();
  await contains("[redacted address]");
  const redactedDownload = page.waitForEvent("download");
  await tools
    .getByRole("button", { name: "Download sanitized bundle" })
    .click();
  assert.equal(
    (await redactedDownload).suggestedFilename(),
    "giwa-sanitized-bundle.json",
  );
  await choose("cli");
  await expect(tools).toContainText(
    "node bin/giwa-console.mjs network --strict",
  );
  await choose("dojang");
  await tools.getByLabel("Attestation UID", { exact: true }).fill(hash);
  await tools.getByRole("button", { name: "Inspect attestation" }).click();
  await contains("isVerified");
  await page.screenshot({
    path: path.join(artifacts, "desktop.png"),
    fullPage: true,
  });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
    "Desktop has horizontal overflow",
  );
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    extraHTTPHeaders: { "X-Forwarded-For": "192.0.2.102" },
  });
  const mp = await mobile.newPage();
  mp.on("pageerror", (e) => errors.push(e.message));
  let apiRequests = 0;
  mp.on("request", (r) => {
    if (new URL(r.url()).pathname.startsWith("/api/")) apiRequests++;
  });
  await mp.goto(base + "?offline=1#tools");
  await expect(
    mp.getByText("Offline report mode", { exact: false }),
  ).toBeVisible();
  const mt = mp.locator("#tools");
  await mt.getByLabel("Or paste report JSON").fill(JSON.stringify(recorded));
  await mt.getByRole("button", { name: "Open report locally" }).click();
  await expect(mp.locator(".result-grid")).toContainText(
    recorded.transaction.from,
  );
  for (const id of checked) {
    await mt.getByLabel("Choose a tool").selectOption(id);
    assert.equal(
      await mp.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
      "Mobile overflow: " + id,
    );
  }
  await mt.getByLabel("Choose a tool").selectOption("simulate");
  await mt.getByRole("button", { name: "Simulate call" }).click();
  await expect(mt.getByRole("alert")).toContainText("Offline mode");
  assert.equal(apiRequests, 0, "Offline mode made an API request");
  await mt.getByLabel("Choose a tool").selectOption("offline");
  await mp.screenshot({
    path: path.join(artifacts, "mobile.png"),
    fullPage: true,
  });
  assert.deepEqual(errors, [], "Browser errors");
  console.log(
    JSON.stringify({
      tools: checked.length,
      desktop: true,
      mobile: true,
      offlineAPIRequests: apiRequests,
      browserErrors: errors.length,
      artifacts,
    }),
  );
} finally {
  await browser.close();
  await new Promise<void>((r) => server.close(() => r()));
}
