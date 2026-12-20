# Contributing

Useful contributions include clearer diagnostics, reproducible bugs, RPC compatibility observations and documentation that makes the first lookup easier.

## Run locally

Use Node.js 22.12 or later. Run `npm ci`, then `npm run dev`. Open the Vite URL printed in the terminal; the API listens on port 19081. The [README](README.md) also documents the production build.

Before opening a pull request, run:

```sh
npm run check
npm test
npm run build
```

Keep changes focused. Add a regression test when changing diagnostic behavior, and preserve the distinction between unavailable, speculative and confirmed observations.

## Report a bug or describe a workflow

Use the issue forms. Include reproducible steps, expected behavior and observed behavior. For transaction issues, an optional public GIWA Sepolia transaction hash and a reviewed diagnostic report help.

Do not include private keys, credentials, environment files or credential-bearing RPC URLs. Security reports belong in [SECURITY.md](SECURITY.md).

This is independent community tooling. Do not imply official GIWA endorsement or compatibility with an untested network. Public examples should use localhost, neutral example domains or official public network endpoints.
