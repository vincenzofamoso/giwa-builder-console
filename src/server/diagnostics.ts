import {
  createPublicClient,
  http,
  decodeFunctionData,
  decodeErrorResult,
  parseAbi,
  formatEther,
  formatGwei,
  isHex,
  type Abi,
  type Hex,
} from "viem";
import { giwaSepolia, EXPLORER } from "../shared/chain";

export const normalClient = createPublicClient({
  chain: giwaSepolia,
  transport: http(
    process.env.GIWA_RPC_URL || giwaSepolia.rpcUrls.default.http[0],
    { timeout: 10000, retryCount: 1 },
  ),
});
const flashClient = createPublicClient({
  chain: giwaSepolia,
  transport: http(
    process.env.GIWA_FLASHBLOCKS_RPC_URL ||
      "https://sepolia-rpc-flashblocks.giwa.io",
    { timeout: 8000, retryCount: 0 },
  ),
});
export function classifyFinality(
  block: bigint | null,
  heads: { latest: bigint; safe?: bigint; finalized?: bigint },
) {
  if (block === null) return "pending";
  if (heads.finalized !== undefined && block <= heads.finalized)
    return "finalized";
  if (heads.safe !== undefined && block <= heads.safe) return "safe";
  return block <= heads.latest ? "sealed" : "preconfirmed";
}
export function freshness(timestamp: bigint, now = Date.now()) {
  const seconds = Math.max(0, Math.floor(now / 1000) - Number(timestamp));
  return { seconds, stale: seconds > 30 };
}
export function decodeCall(input: Hex, abi?: Abi) {
  if (input === "0x")
    return {
      name: "Native ETH transfer",
      signature: null,
      args: [],
      source: "transaction",
    };
  if (abi) {
    try {
      const decoded = decodeFunctionData({ abi, data: input });
      return {
        name: decoded.functionName,
        args: decoded.args || [],
        source: "verified explorer ABI",
      };
    } catch {}
  }
  return {
    name: "Unknown contract call",
    selector: input.slice(0, 10),
    args: [],
    source: "raw calldata",
    note: "No matching verified ABI. A selector alone does not establish a function signature.",
  };
}
const standardErrors = parseAbi([
  "error Error(string)",
  "error Panic(uint256)",
]);
export function decodeRevert(data: unknown, abi?: Abi) {
  if (typeof data !== "string" || !isHex(data)) return null;
  try {
    const r = decodeErrorResult({
      abi: [...standardErrors, ...(abi || [])],
      data,
    });
    return { name: r.errorName, args: r.args || [] };
  } catch {
    return { name: "Unrecognized revert", data };
  }
}
export class Diagnostics {
  constructor(
    readonly rpc: any = normalClient,
    readonly flash: any = flashClient,
    readonly fetcher: typeof fetch = fetch,
  ) {}
  async assertNetwork() {
    if ((await this.rpc.getChainId()) !== giwaSepolia.id)
      throw new Error("WRONG_CHAIN");
  }
  async network(address?: Hex) {
    await this.assertNetwork();
    const started = performance.now();
    const [latest, safe, finalized, pending, flashChain] =
      await Promise.allSettled([
        this.rpc.getBlock({ blockTag: "latest" }),
        this.rpc.getBlock({ blockTag: "safe" }),
        this.rpc.getBlock({ blockTag: "finalized" }),
        this.flash.getBlock({ blockTag: "pending" }),
        this.flash.getChainId(),
      ]);
    if (latest.status !== "fulfilled" || latest.value.number === null)
      throw new Error("RPC_UNAVAILABLE");
    const latestBlock = latest.value;
    let nonce = null;
    if (address) {
      const [sealedNonce, pendingNonce] = await Promise.all([
        this.rpc.getTransactionCount({ address, blockTag: "latest" }),
        this.rpc.getTransactionCount({ address, blockTag: "pending" }),
      ]);
      nonce = {
        address,
        sealed: sealedNonce,
        pending: pendingNonce,
        queued: Math.max(0, pendingNonce - sealedNonce),
        note: "A higher pending nonce can be normal. This comparison alone cannot prove a stuck transaction.",
      };
    }
    const warnings: string[] = [];
    if (safe.status !== "fulfilled") warnings.push("Safe head unavailable");
    if (finalized.status !== "fulfilled")
      warnings.push("Finalized head unavailable");
    const flashReady =
      flashChain.status === "fulfilled" &&
      flashChain.value === giwaSepolia.id &&
      pending.status === "fulfilled";
    if (!flashReady)
      warnings.push(
        "Flashblocks endpoint unavailable or reports a different chain",
      );
    return {
      chainId: giwaSepolia.id,
      network: "GIWA Sepolia",
      checkedAt: new Date().toISOString(),
      latencyMs: Math.round(performance.now() - started),
      latest: {
        number: latestBlock.number,
        timestamp: latestBlock.timestamp,
        hash: latestBlock.hash,
        ...freshness(latestBlock.timestamp),
      },
      safe: safe.status === "fulfilled" ? safe.value.number : null,
      finalized:
        finalized.status === "fulfilled" ? finalized.value.number : null,
      flashblocks: {
        available: flashReady,
        pending: flashReady ? pending.value.number : null,
        note: "Pending state is speculative and can change before a block is sealed.",
      },
      nonce,
      warnings,
    };
  }
  async verifiedABI(address: Hex): Promise<Abi | undefined> {
    try {
      const response = await this.fetcher(
        `${EXPLORER}/api/v2/smart-contracts/${address}`,
        { signal: AbortSignal.timeout(7000), redirect: "error" },
      );
      if (!response.ok) return;
      const text = await response.text();
      if (text.length > 2000000) return;
      const data = JSON.parse(text);
      if (Array.isArray(data.abi) && data.abi.length < 2000) return data.abi;
    } catch {}
  }
  async transaction(hash: Hex) {
    await this.assertNetwork();
    let transaction: any;
    let receipt: any = null;
    let receiptSource = "sealed RPC";
    let flashChecked: boolean | undefined;
    const flashReady = async () => {
      if (flashChecked === undefined)
        flashChecked = await this.flash
          .getChainId()
          .then((id: number) => id === giwaSepolia.id)
          .catch(() => false);
      return flashChecked;
    };
    try {
      transaction = await this.rpc.getTransaction({ hash });
    } catch (error: any) {
      if (error?.name !== "TransactionNotFoundError" || !(await flashReady()))
        throw error;
      transaction = await this.flash.getTransaction({ hash });
    }
    try {
      receipt = await this.rpc.getTransactionReceipt({ hash });
    } catch (error: any) {
      if (error?.name !== "TransactionReceiptNotFoundError") throw error;
    }
    if (!receipt && (await flashReady())) {
      try {
        receipt = await this.flash.getTransactionReceipt({ hash });
        if (receipt) receiptSource = "Flashblocks RPC";
      } catch {
        /* An unavailable preconfirmation remains pending. */
      }
    }
    const [latest, safe, finalized, abi] = await Promise.all([
      this.rpc.getBlockNumber(),
      this.rpc.getBlock({ blockTag: "safe" }).catch(() => null),
      this.rpc.getBlock({ blockTag: "finalized" }).catch(() => null),
      transaction.to
        ? this.verifiedABI(transaction.to)
        : Promise.resolve(undefined),
    ]);
    const finality =
      receiptSource === "Flashblocks RPC"
        ? "preconfirmed"
        : classifyFinality(receipt?.blockNumber ?? null, {
            latest,
            safe: safe?.number,
            finalized: finalized?.number,
          });
    const suggestions: string[] = [];
    let replay: any = null;
    if (receiptSource === "Flashblocks RPC")
      suggestions.push(
        "This execution result is a speculative Flashblocks preconfirmation. Wait for a sealed receipt before relying on its outcome.",
      );
    if (!receipt)
      suggestions.push(
        "The sealed RPC has no receipt yet. Check the sender’s latest and pending nonce before retrying; a missing receipt does not prove failure.",
      );
    if (receipt?.status === "reverted") {
      suggestions.push(
        "The transaction reverted. Check the decoded arguments, token allowance, balance and contract requirements.",
      );
      if (
        transaction.to &&
        receipt.blockNumber > 0n &&
        receiptSource === "sealed RPC"
      ) {
        try {
          await this.rpc.call({
            account: transaction.from,
            to: transaction.to,
            data: transaction.input,
            value: transaction.value,
            blockNumber: receipt.blockNumber - 1n,
          });
          replay = {
            outcome: "no revert",
            note: "Replay at the preceding block may differ from execution state within the mined block.",
          };
        } catch (e: any) {
          let item = e;
          let data;
          for (let i = 0; i < 8 && item; i++, item = item.cause)
            if (typeof item.data === "string") data = item.data;
          replay = {
            outcome: "reverted or unavailable",
            decoded: decodeRevert(data, abi),
            note: "Best-effort replay at the preceding block; this is not an execution trace.",
          };
        }
      }
    }
    if (receipt?.gasUsed === transaction.gas)
      suggestions.push(
        "Execution consumed the entire gas limit. Check for out-of-gas or a contract that deliberately exhausts gas.",
      );
    if (receipt?.status === "success")
      suggestions.push(
        "Execution succeeded. Check emitted events and expected state changes before treating an application action as complete.",
      );
    return {
      chainId: giwaSepolia.id,
      checkedAt: new Date().toISOString(),
      hash,
      explorer: `${EXPLORER}/tx/${hash}`,
      status: receipt?.status || "pending",
      finality,
      receiptSource,
      from: transaction.from,
      to: transaction.to,
      value: formatEther(transaction.value),
      nonce: transaction.nonce,
      block: receipt?.blockNumber ?? null,
      blockHash: receipt?.blockHash ?? null,
      gasLimit: transaction.gas,
      gasUsed: receipt?.gasUsed ?? null,
      executionFee: receipt
        ? formatEther(
            BigInt(receipt.gasUsed) * BigInt(receipt.effectiveGasPrice),
          )
        : null,
      feeNote: "Execution fee only; additional L1 data fees may apply.",
      gasPriceGwei: transaction.gasPrice
        ? formatGwei(transaction.gasPrice)
        : null,
      decoded: transaction.to
        ? decodeCall(transaction.input, abi)
        : {
            name: "Contract deployment",
            args: [],
            source: "creation bytecode",
          },
      calldata: transaction.input,
      logs: receipt?.logs || [],
      replay,
      suggestions,
    };
  }
  async recent() {
    await this.assertNetwork();
    let head = await this.rpc.getBlockNumber();
    for (let n = 0; n < 5; n++) {
      const b = await this.rpc.getBlock({ blockNumber: head - BigInt(n) });
      if (b.transactions.length) return { hash: b.transactions[0] };
    }
    try {
      const response = await this.fetcher(
        `${EXPLORER}/api/v2/transactions?filter=validated`,
        { signal: AbortSignal.timeout(7000), redirect: "error" },
      );
      if (response.ok) {
        const text = await response.text();
        if (text.length < 2000000) {
          const data = JSON.parse(text);
          if (Array.isArray(data.items)) {
            const item = data.items.find(
              (t: any) =>
                typeof t?.hash === "string" &&
                /^0x[0-9a-fA-F]{64}$/.test(t.hash),
            );
            if (item) return { hash: item.hash };
          }
        }
      }
    } catch {}
    return { hash: null };
  }
}
