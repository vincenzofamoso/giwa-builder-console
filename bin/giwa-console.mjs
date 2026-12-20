#!/usr/bin/env node
// Dependency-free read-only client for a running GIWA Builder Console.
const args = process.argv.slice(2);
function invalid() {
  console.error(
    "Usage: giwa-console <network|transaction|proxy|fees> [hash-or-address] [--strict] [--console-url URL]",
  );
  process.exit(2);
}
const command = args.shift();
if (command === "--help") {
  console.log(
    "Read-only GIWA diagnostics. Commands: network, transaction HASH, proxy ADDRESS, fees HASH. Options: --console-url URL, --strict. Node 22.12+.",
  );
  process.exit(0);
}
if (!["network", "transaction", "proxy", "fees"].includes(command)) invalid();
let base = process.env.GIWA_CONSOLE_URL || "http://127.0.0.1:19081/",
  strict = false,
  value;
while (args.length) {
  const arg = args.shift();
  if (arg === "--strict") strict = true;
  else if (arg === "--console-url" && args.length) base = args.shift();
  else if (!arg.startsWith("--") && value === undefined) value = arg;
  else invalid();
}
if (command === "network" && value !== undefined) invalid();
if (
  ["transaction", "fees"].includes(command) &&
  !/^0x[0-9a-fA-F]{64}$/.test(value || "")
)
  invalid();
if (command === "proxy" && !/^0x[0-9a-fA-F]{40}$/.test(value || "")) invalid();
try {
  const url = new URL(base);
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !["http:", "https:"].includes(url.protocol) ||
    (url.protocol === "http:" &&
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
  )
    invalid();
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  const route =
    command === "network"
      ? "api/network"
      : command === "transaction"
        ? "api/transactions/" + value
        : "api/tools/" + command + "/" + value;
  const response = await fetch(new URL(route, url), {
    redirect: "error",
    signal: AbortSignal.timeout(30000),
  });
  const text = await response.text();
  if (!response.ok || text.length > 1048576) throw new Error();
  const report = JSON.parse(text);
  if (command === "network" || command === "transaction") {
    if (report.chainId !== 91342) throw new Error();
  }
  console.log(JSON.stringify(report, null, 2));
  if (
    strict &&
    ((command === "network" &&
      (!report.latest || report.latest.stale !== false)) ||
      (command === "transaction" &&
        (report.status !== "success" ||
          !["sealed", "safe", "finalized"].includes(report.finality))) ||
      report.available === false ||
      report.hasCode === false)
  )
    process.exitCode = 1;
} catch {
  console.error(
    "Diagnostic request failed or returned an invalid chain response. Check the console service and inputs.",
  );
  process.exitCode = 1;
}
