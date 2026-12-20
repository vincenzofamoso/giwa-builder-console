# Inspect a GIWA Sepolia transaction

This walkthrough uses a real read-only lookup. It requires no signer, funded wallet or transaction submission.

## 1. Start the console

Follow the [quickstart](../README.md#try-it-locally), then open `http://127.0.0.1:19081`.

Check that the workspace says **GIWA Sepolia · 91342**. The network cards show a sealed head, RPC diagnostic timing and Flashblocks availability. An unavailable optional endpoint is not evidence that the whole chain has stopped.

## 2. Inspect a transaction

Choose **Use a recent transaction** for a current example, or paste this historical transaction:

`0xe38d4ae3629398163a0fb53dab37caab15d933f76d7e8dda6645ec6fe7ced136`

[View it in the official explorer](https://sepolia-explorer.giwa.io/tx/0xe38d4ae3629398163a0fb53dab37caab15d933f76d7e8dda6645ec6fe7ced136).

Choose **Inspect transaction**. Read execution status and finality separately. A Flashblocks receipt is a speculative preconfirmation; a sealed receipt is a different observation. Safe and finalized are later checkpoints.

## 3. Interpret the recorded result

The [saved report](examples/giwa-diagnostics.json) was captured at **2026-12-20 14:01:37 UTC**:

| Field | Captured value |
| --- | --- |
| Chain ID | `91342` |
| Receipt source | `sealed RPC` |
| Execution status | `success` |
| Finality at capture | `sealed` |
| Block | `44430177` |
| Gas used | `46170` |
| Call | `Unknown contract call` |
| Selector | `0x3db6be2b` |

These values describe the observation at capture time. Later lookups can show different finality, and explorer verification can change what is decodable.

Open **Call data**. The captured call had no matching verified ABI, so the console retained its selector and raw calldata instead of guessing a function name. A successful receipt shows that execution completed, but does not by itself prove the intended application outcome. Check relevant events and state changes too.

## 4. Export something useful

Choose **Export report**. The downloaded JSON contains `generatedBy`, a network snapshot and the transaction result. The [checked-in example](examples/giwa-diagnostics.json) has the same report structure.

When asking for help, include what you expected, what the console showed and the capture time. Reports can contain public wallet addresses and calldata; review the contents before sharing. Never attach credentials or a private RPC URL containing an API key.

## Use the API

With the local server running:

```sh
curl --fail http://127.0.0.1:19081/health
curl --fail http://127.0.0.1:19081/api/network
curl --fail http://127.0.0.1:19081/api/recent
curl --fail http://127.0.0.1:19081/api/transactions/0xe38d4ae3629398163a0fb53dab37caab15d933f76d7e8dda6645ec6fe7ced136
```

The transaction endpoint returns the transaction result. The UI export combines that result with its separately captured network snapshot. Validation errors return 400; an unknown transaction returns 404; upstream failures return 502. A wrong configured chain disables diagnostics with 503.

For a nonce comparison, pass a public wallet address to `/api/network?address=0x...`. A higher pending nonce can be normal and does not, by itself, prove a transaction is stuck.

## Tell us what was missing

If you could not explain a transaction, [open a builder-feedback issue](https://github.com/vincenzofamoso/giwa-builder-console/issues/new?template=builder_feedback.yml). Describe the task and the diagnostic you needed. Useful real workflows guide the next improvement.
