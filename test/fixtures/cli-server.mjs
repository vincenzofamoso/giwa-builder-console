import { createServer } from "node:http";
const server = createServer((_req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.end(
    JSON.stringify({ chainId: 91342, latest: { number: "100", stale: false } }),
  );
});
server.listen(19192, "127.0.0.1");
process.on("SIGTERM", () => server.close());
