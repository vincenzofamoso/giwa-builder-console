import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import path from "node:path";
import { toolRoutes } from "./tool-routes";
import { Diagnostics } from "./diagnostics";
const hash = z.string().regex(/^0x[0-9a-fA-F]{64}$/);
const address = z.string().regex(/^0x[0-9a-fA-F]{40}$/);
export function createApp(diagnostics = new Diagnostics()) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", "loopback");
  app.set("json replacer", (_: string, v: unknown) =>
    typeof v === "bigint" ? v.toString() : v,
  );
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          connectSrc: ["'self'"],
          imgSrc: ["'self'", "data:"],
        },
      },
    }),
  );
  app.use(
    "/api",
    rateLimit({
      windowMs: 60000,
      limit: 40,
      standardHeaders: "draft-8",
      legacyHeaders: false,
    }),
  );
  app.use("/api/tools", express.json({ limit: "128kb" }));
  app.get("/health", (_req, res) =>
    res.json({ ok: true, service: "giwa-builder-console", chainId: 91342 }),
  );
  app.get("/api/network", async (req, res) => {
    const a =
      req.query.address === undefined
        ? undefined
        : address.parse(req.query.address);
    res.json(await diagnostics.network(a as `0x${string}` | undefined));
  });
  app.get("/api/transactions/:hash", async (req, res) =>
    res.json(
      await diagnostics.transaction(
        hash.parse(req.params.hash) as `0x${string}`,
      ),
    ),
  );
  app.get("/api/recent", async (_req, res) =>
    res.json(await diagnostics.recent()),
  );
  app.use("/api/tools", toolRoutes(diagnostics));
  app.use("/api", (_req, res) =>
    res.status(404).json({ error: "Unknown API route" }),
  );
  app.use(express.static(path.resolve("dist/web")));
  app.get("/{*path}", (_req, res) =>
    res.sendFile(path.resolve("dist/web/index.html")),
  );
  app.use(
    (
      error: any,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      if (error?.type === "entity.too.large")
        return res.status(413).json({ error: "Request body exceeds 128 KB." });
      if (error?.type === "entity.parse.failed")
        return res
          .status(400)
          .json({ error: "Request body must be valid JSON." });
      if (error instanceof z.ZodError)
        return res.status(400).json({
          error:
            "Invalid input. Check addresses, hashes, hex data and required fields.",
        });
      if (error?.message === "WRONG_CHAIN")
        return res.status(503).json({
          error:
            "Configured RPC is not GIWA Sepolia. Diagnostics are disabled until the endpoint is corrected.",
        });
      if (error?.name === "TransactionNotFoundError")
        return res.status(404).json({
          error:
            "Transaction not found on GIWA Sepolia. Confirm the network and hash.",
        });
      res.status(502).json({
        error:
          "The upstream service could not complete this request. Try again shortly.",
      });
    },
  );
  return app;
}
