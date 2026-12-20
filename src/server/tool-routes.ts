import { inspectAttestation } from "./dojang";
import { inspectBulk } from "./bulk";
import { compareProviders } from "./providers";
import { feeBreakdown } from "../shared/fees";
import { inspectAllowance } from "./allowance";
import { inspectProxy } from "./proxy";
import { readContract } from "./contract-read";
import { stateChanges } from "../shared/state-diff";
import { simulate } from "./simulation";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import type { Diagnostics } from "./diagnostics";
import { hashInput, capability } from "./rpc-support";
export function flattenTrace(root: any) {
  const rows: any[] = [];
  let truncated = false;
  function visit(node: any, depth: number, parent: number | null) {
    if (!node || typeof node !== "object") return;
    if (rows.length >= 500 || depth > 20) {
      truncated = true;
      return;
    }
    const id = rows.length;
    rows.push({
      id,
      parent,
      depth,
      type: node.type,
      from: node.from,
      to: node.to,
      value: node.value,
      gasUsed: node.gasUsed,
      input:
        typeof node.input === "string"
          ? node.input.slice(0, 131074)
          : undefined,
      output:
        typeof node.output === "string"
          ? node.output.slice(0, 8194)
          : undefined,
      error: node.error,
      revertReason: node.revertReason,
    });
    if (Array.isArray(node.calls))
      for (const child of node.calls) visit(child, depth + 1, id);
  }
  visit(root, 0, null);
  return { rows, truncated };
}
export function toolRoutes(d: Diagnostics) {
  const router = Router();
  router.use(
    rateLimit({
      windowMs: 60000,
      limit: 20,
      standardHeaders: "draft-8",
      legacyHeaders: false,
    }),
  );
  router.get("/trace/:hash", async (req, res) => {
    const hash = hashInput.parse(req.params.hash);
    await d.assertNetwork();
    const trace = await capability(d.rpc, "debug_traceTransaction", [
      hash,
      { tracer: "callTracer", timeout: "5s" },
    ]);
    res.json({
      ...trace,
      result: trace.available ? flattenTrace(trace.result) : undefined,
    });
  });
  router.post("/simulate", async (req, res) =>
    res.json(await simulate(d, req.body)),
  );
  router.get("/state/:hash", async (req, res) => {
    const hash = hashInput.parse(req.params.hash);
    await d.assertNetwork();
    const diff = await capability(d.rpc, "debug_traceTransaction", [
      hash,
      {
        tracer: "prestateTracer",
        tracerConfig: { diffMode: true },
        timeout: "5s",
      },
    ]);
    res.json({
      ...diff,
      result: diff.available ? stateChanges(diff.result) : undefined,
    });
  });
  router.post("/read", async (req, res) =>
    res.json(await readContract(d, req.body)),
  );
  router.get("/proxy/:address", async (req, res) =>
    res.json(await inspectProxy(d, req.params.address)),
  );
  router.post("/allowance", async (req, res) =>
    res.json(await inspectAllowance(d, req.body)),
  );
  router.get("/fees/:hash", async (req, res) => {
    const hash = hashInput.parse(req.params.hash);
    await d.assertNetwork();
    res.json(
      feeBreakdown(
        await d.rpc.request({
          method: "eth_getTransactionReceipt",
          params: [hash],
        }),
      ),
    );
  });
  router.get("/observe/:hash", async (req, res) =>
    res.json(
      await d.transaction(hashInput.parse(req.params.hash) as `0x${string}`),
    ),
  );
  router.post("/providers", async (req, res) =>
    res.json(await compareProviders(d, req.body)),
  );
  router.get("/health", async (_req, res) => res.json(await d.network()));
  router.post(
    "/bulk",
    rateLimit({
      windowMs: 60000,
      limit: 3,
      standardHeaders: "draft-8",
      legacyHeaders: false,
    }),
    async (req, res) => res.json(await inspectBulk(d, req.body)),
  );
  router.post("/dojang", async (req, res) =>
    res.json(await inspectAttestation(d, req.body)),
  );
  return router;
}
