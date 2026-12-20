import { decodeEventLog, parseAbi, type Abi } from "viem";
const standard = parseAbi([
  "event Transfer(address indexed from,address indexed to,uint256 value)",
  "event Approval(address indexed owner,address indexed spender,uint256 value)",
]);
export function decodeEvents(logs: any[], abi: Abi = []) {
  return logs.slice(0, 1000).map((log, index) => {
    for (const [candidate, source] of [
      [abi, "User-provided ABI"],
      [standard, "Standard ERC-20 event layout"],
    ] as const) {
      if (!candidate.length) continue;
      try {
        const decoded = decodeEventLog({
          abi: candidate,
          data: log.data,
          topics: log.topics,
          strict: true,
        });
        return {
          index,
          address: log.address,
          name: decoded.eventName,
          args: decoded.args,
          source,
          raw: log,
        };
      } catch {
        /* Keep unmatched logs intact. */
      }
    }
    return {
      index,
      address: log.address,
      name: "Unknown event",
      source: "Raw log",
      raw: log,
    };
  });
}
