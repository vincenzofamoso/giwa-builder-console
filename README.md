# GIWA Builder Console

**Understand a GIWA Sepolia transaction before you retry it.**

Inspect execution status, decoded calls, chain checkpoints and pending nonces in one read-only workspace. Export a JSON report when you need a second pair of eyes.

[![CI](https://github.com/vincenzofamoso/giwa-builder-console/actions/workflows/ci.yml/badge.svg)](https://github.com/vincenzofamoso/giwa-builder-console/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

![GIWA Builder Console showing a real Sepolia transaction and chain checkpoints](docs/assets/console-overview.png)

Independent community tooling, not an official GIWA product. Built for **GIWA Sepolia, chain ID 91342**. No wallet connection, API key or test ETH is needed to inspect transactions with the default public RPCs.

## Try it locally

Requires **Node.js 22.12 or later** and npm. With Node already installed:

```sh
git clone https://github.com/vincenzofamoso/giwa-builder-console.git
cd giwa-builder-console
npm ci
npm run build
npm start
```

Open **[127.0.0.1:19081](http://127.0.0.1:19081)**. Choose **Use a recent transaction**, or paste a GIWA Sepolia transaction hash. Open **Call data**, inspect the chain checkpoints, then choose **Export report**.

For development, run `npm run dev` and open the Vite URL printed in the terminal. The API uses port 19081.

## See the workflow

![Recorded workflow: check the network, inspect a transaction, and export its report](docs/assets/console-demo.gif)

The recording replays [an actual RPC report](docs/examples/giwa-diagnostics.json) captured on December 20, 2026. It is a historical example, not a live network-status indicator. [Follow the walkthrough](docs/walkthrough.md) or [try the diagnostic API](docs/walkthrough.md#use-the-api).

In that example, execution succeeded in block **44,430,177**, while the call selector had no matching verified ABI. The console left the call **unknown**, showed its raw selector and preserved the execution result. Success alone does not identify the function or prove an application's intended outcome.

## What you can check

| Question | What the console shows |
| --- | --- |
| Did my transaction execute? | Receipt status and source, block, gas usage and emitted logs. |
| Is that result settled? | Separate pending, speculative Flashblocks, sealed, safe and finalized states. Missing checkpoints remain unavailable. |
| What did the call do? | Arguments decoded from a matching verified explorer ABI, or an explicitly unknown call with raw calldata. |
| Is the RPC responding? | Expected chain ID, block freshness, checkpoint availability and diagnostic round-trip time. |
| Is my wallet nonce ahead? | Latest and pending nonce comparison, with its limitations explained. |
| What should I share in a bug report? | A downloadable JSON snapshot with timestamps and the RPC's observed state. |

For reverted transactions, the console also attempts a replay at the preceding block and labels it as best effort. It does not provide an execution trace.

## Configuration

The defaults use GIWA's public Sepolia endpoints. No environment file is required for the quickstart. Export environment variables in your shell when overriding them; the app does not automatically load `.env` files.

| Variable | Default |
| --- | --- |
| `PORT` | `19081` |
| `HOST` | `127.0.0.1` |
| `GIWA_RPC_URL` | `https://sepolia-rpc.giwa.io` |
| `GIWA_FLASHBLOCKS_RPC_URL` | `https://sepolia-rpc-flashblocks.giwa.io` |

The server verifies chain ID 91342. Endpoint overrides are operator configuration, never HTTP input. Public RPC endpoints have rate limits; a busy deployment needs a suitable provider. Checks run on request, with no background poller.

## Boundaries

- Read-only: no signer, custodial keys, wallet connection or transaction broadcasting.
- Testnet only. This project makes no mainnet-availability claim.
- Unknown selectors stay unknown. Selector matching alone does not establish a function signature.
- Pending state is speculative; sealed blocks can still reorganize.
- A preceding-block replay cannot reproduce every intra-block state change.
- The execution-fee field excludes any additional L1 data fees.
- RPCs and the verified-contract explorer are external dependencies. Reports describe their view at the time of inspection.

## Help improve it

[Report a bug](https://github.com/vincenzofamoso/giwa-builder-console/issues/new?template=bug_report.yml) or [tell us about your builder workflow](https://github.com/vincenzofamoso/giwa-builder-console/issues/new?template=builder_feedback.yml). A transaction you could not understand, an unclear message or a missing diagnostic is useful feedback.

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and checks, and [SECURITY.md](SECURITY.md) for security reports. For attestation-based access control, see the companion [Dojang Access Kit](https://github.com/vincenzofamoso/dojang-access-kit).

If this saves you debugging time, consider starring the repository.

## Validation and license

`npm test` covers finality boundaries, missing heads, wrong networks, ABI decoding and invalid requests. `npm run build` checks TypeScript and builds the frontend and server. [MIT licensed](LICENSE).

## Builder tools

Open **Builder tools** below the transaction inspector. These tools are read-only.

- **Custom ABI decoder:** upload a JSON ABI or artifact and decode calldata locally, with user-provided provenance clearly shown.
- **Readable event logs:** decode matching custom ABI events or standard ERC-20 layouts while preserving every raw log. Amounts retain raw units.
- **Visual call traces:** inspect a bounded nested call tree, including caught inner failures. Requires an operator-configured RPC exposing `debug_traceTransaction` with `callTracer`; unsupported methods are reported explicitly.
- **Transaction simulator:** preview a single call using `eth_simulateV1` against the selected state. Pending simulation uses the chain-checked Flashblocks endpoint. No wallet, signature, or transaction broadcast is involved. [GIWA method documentation](https://docs.giwa.io/giwa-chain/en/network-information/flashblocks).
- **State-change viewer:** inspect native balance, nonce, code and storage differences from `prestateTracer` in diff mode. Missing fields remain unknown, and results are bounded to 1,000 changes.
- **Contract reader:** select a view/pure function from your loaded ABI, enter JSON arguments, and read latest, safe or finalized state. Overloads are selected by their full parameter list; write functions are rejected server-side.
- **Proxy inspector:** observe [ERC-1967](https://eips.ethereum.org/EIPS/eip-1967) implementation/admin/beacon slots and exact EIP-1167 clone bytecode at one sealed block. A missing pattern is not evidence that a contract is immutable.
- **Allowance checker:** read an exact token/owner/spender allowance at a pinned block. Optional metadata failures never turn into an assumed decimal count. Maximum approvals are identified without making safety claims.
- **Fee breakdown:** separate receipt-derived execution fees, explicit L1 data fees and explicit operator fees. A known subtotal is always labelled as such; omitted fields are never treated as zero or estimated from current parameters.
- **Live transaction timeline:** bounded, cancellable observation of pending/preconfirmed/sealed/safe/finalized state. Polling pauses in hidden tabs and stops at finalization or 15 minutes. Receipt-hash changes and finality regressions are marked as possible reorganizations. Observation timestamps are not block-production timestamps.
- **Flashblocks timing dashboard:** collect up to 20 session measurements of observed preconfirmation/sealing/checkpoint intervals. Missing stages stay null; possible reorganizations invalidate intervals. This is a browser observation tool, not a benchmark of consensus latency.
- **RPC comparison:** compare sealed/pending block observations, receipts and wallet nonces across the two operator-configured providers. Wrong-chain providers are quarantined before reading transaction data. URLs and raw upstream errors are excluded.
- **RPC health history:** chart request latency, failures and stale-block observations in a bounded ten-minute browser session. Hidden tabs pause collection. Errors are counted separately rather than included as zero-latency samples.
- **Bulk transaction inspector:** inspect up to ten unique hashes with concurrency limited to two. Results keep input order and per-row errors. Export the batch as JSON; this route is additionally limited to three batches per minute per client.
- **Saved workspaces:** keep up to 50 labelled contracts, transaction hashes and ABIs in versioned browser storage. Load an ABI without triggering RPC work. Export/import a validated library (256 KB maximum); importing explicitly replaces the local library.
- **Offline report viewer:** open `?offline=1#tools` to block every app API request, then import a recorded JSON report (maximum 1 MB). The imported snapshot also populates the main inspector. Report text is untrusted historical data; importing does not verify it on-chain.
- **Report comparison:** compare two validated snapshots locally using escaped JSON Pointer paths. Missing fields and null values remain distinct; timestamps can be ignored. The viewer bounds displayed differences and does not infer reorganizations from ordinary snapshot differences.
- **Privacy-aware report builder:** preview a sanitized sharing bundle with optional address, byte-data, log and URL removal plus literal private terms. Downloads and issue-editor links use the sanitized copy only. Large drafts require manual attachment; opening an editor never submits an issue. Review every preview because arbitrary decoded data can contain sensitive information.
- **CLI and GitHub Action:** dependency-free read-only commands and a composite action, exercised against a deterministic fixture in CI.

### CLI and GitHub Actions

Requires Node 22.12+ and an existing console service. From a clone:

```sh
node bin/giwa-console.mjs network --strict
node bin/giwa-console.mjs transaction 0xe38d4ae3629398163a0fb53dab37caab15d933f76d7e8dda6645ec6fe7ced136 --strict
```

Use `--console-url https://console.example.org/` or `GIWA_CONSOLE_URL` for a trusted remote console. Embedded credentials, query strings and insecure non-localhost HTTP are rejected. No signing or broadcast commands exist. Exit codes: 0 successful request; 1 request/chain failure or strict diagnostic failure; 2 invalid invocation. Strict mode requires fresh network data or a successful sealed/safe/finalized transaction; unavailable fee results and contracts without code also fail.

After checkout and Node setup, a local action step is:

```yaml
- uses: ./.github/actions/diagnose
  with:
    console-url: https://console.example.org/
    command: network
    strict: 'true'
```

Other repositories can use `vincenzofamoso/giwa-builder-console/.github/actions/diagnose@COMMIT_SHA`, pinned to a reviewed commit. Set `value` for a transaction hash or proxy address. Inputs are passed through environment variables rather than interpolated into shell code. The action prints diagnostic JSON; review the service's output before using it in public workflow logs. [Composite-action documentation](https://docs.github.com/en/actions/tutorials/create-actions/create-a-composite-action).

### Dojang attestation inspector

Inspect a UID against the official GIWA Sepolia EAS predeploy, at one sealed block. The tool shows issuance time, expiry, revocation, recipient, attester, schema registry information and known schema payloads. Optional expected issuer/recipient/schema fields produce explicit match results. A false Verified Address claim remains false even when the record is active; activity alone never establishes trust or access eligibility. Balance proof arrays are decoded as payloads, not validated. [Official deployment and schema reference](https://docs.giwa.io/giwa-chain/en/giwa-ecosystem/dojang/contracts).

All 20 tools are available through the Builder tools selector. Advanced methods depend on the configured provider: the public RPC may decline tracing or simulation. Unsupported capabilities are shown explicitly, while other upstream failures remain errors. No tool signs or broadcasts transactions.

### Browser integration checks

After `npm ci`, run `npx playwright install chromium`, `npm run build` and `npm run test:browser`. The deterministic fixture exercises every tool through the real UI and API, checks desktop/mobile overflow, verifies downloads and local workspace behavior, and asserts that offline mode makes zero API requests. It uses no external RPC or signing keys. CI runs this alongside the unit/API suite and the composite action fixture.

Simulation offers two explicit modes: **execution only** (the default, like `eth_call`, skips transaction funding/nonce/fee validation) and **transaction validation** (requires a sender, gas limit and fee cap). The tool never silently downgrades validation after a rejection. Fee-cap failures are explained without exposing upstream connection details. The [Geth simulation reference](https://geth.ethereum.org/docs/interacting-with-geth/rpc/ns-eth#eth-simulate-v1) describes the validation distinction.

The state-change viewer follows [Geth prestateTracer diff semantics](https://geth.ethereum.org/docs/developers/evm-tracing/built-in-tracers): unchanged basic account fields can appear only in `pre` and are excluded from the change list. Storage insertions/clears and account creation/removal are labelled separately; an omitted value is never silently displayed as a numeric zero.
