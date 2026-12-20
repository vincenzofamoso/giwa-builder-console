import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import type { Diagnostics } from "./diagnostics";
export const hashInput = z.string().regex(/^0x[0-9a-fA-F]{64}$/);
export const addressInput = z.string().regex(/^0x[0-9a-fA-F]{40}$/);
export const hexInput = z
  .string()
  .regex(/^0x(?:[0-9a-fA-F]{2})*$/)
  .max(131074);
export function unsupported(error: any) {
  for (let e = error, n = 0; e && n < 8; e = e.cause, n++)
    if (e.code === -32601 || e.code === 4200) return true;
  return false;
}
export async function capability(
  client: any,
  method: string,
  params: unknown[],
) {
  try {
    return {
      available: true,
      method,
      result: await client.request({ method, params }),
    };
  } catch (error) {
    if (unsupported(error))
      return {
        available: false,
        method,
        reason: "This RPC does not support this method.",
      };
    throw error;
  }
}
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
  return router;
}
