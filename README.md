# GIWA Builder Console

A read-only diagnostic console for GIWA Sepolia transactions, RPC health and Flashblocks.

Independent community tooling; not an official GIWA product.

## Development

Requires Node.js 22 or later. Run `npm ci`, then `npm run dev`.

GIWA Sepolia uses chain ID 91342 and test ETH. Production-chain transactions are outside this project's current scope.

## Features

- Read-only transaction inspection, verified-explorer ABI decoding, logs and gas usage.
- Separate pending, speculative Flashblocks preconfirmations, sealed, safe and finalized states; unavailable heads remain unknown.
- Best-effort preceding-block replay for reverted calls, with its state limitations exposed.
- Standard RPC and Flashblocks health checks, block age and wallet nonce comparison.
- Downloadable JSON reports. No signer, custodial keys or transaction broadcasting.

## Run

```sh
npm ci
npm test
npm run build
PORT=19081 npm start
```

Open `http://127.0.0.1:19081`. `npm run dev` starts the Vite frontend and API separately.

Configure `GIWA_RPC_URL` and `GIWA_FLASHBLOCKS_RPC_URL` on the server. The service verifies chain ID 91342. Endpoint overrides come only from operator configuration, never HTTP input. `/health` checks the service, `/api/network` checks chain connectivity, and `/api/transactions/:hash` inspects a transaction. Public RPC endpoints are rate-limited; production traffic needs a suitable provider. Checks are request-driven; the app runs no background poller.

RPCs and the explorer are external dependencies. An unverified selector is shown as unknown. Replay at the preceding block cannot reproduce every intra-block state change, and the execution-fee field excludes any additional L1 data fees. This console is not a mainnet-availability announcement.

## Validation

`npm test` covers finality boundaries, missing heads, wrong networks, ABI decoding and invalid requests. `npm run build` runs the TypeScript compiler and produces the frontend and server.
