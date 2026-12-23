# Torn Stubs

When receipts lose their operation numbers, see which seats you can still be sure about.

A door clerk holds three torn receipts. Several payments in the same Stellar transaction went to the same account, so destination and asset cannot tell them apart. Torn Stubs tries every one-to-one assignment of receipts to payments and clears only the pairs that are the same in **all** of them. Everything else stays on hold, with the competing assignments side by side.

**For:** box-office and door staff at small venues that sell a group booking as one transaction with one payment per seat. This is a hackathon demo; no venue has used it.

[Watch the demo video](https://github.com/vicarious-stack/stellar-torn-stubs/releases/tag/demo-walkthrough) (2:00, captioned MP4).

## How to run

Needs Node.js 22.12 or later and npm. Tested on Windows and Linux.

```sh
npm ci
npm start
```

Open http://127.0.0.1:4173. No secrets and no required environment variables (`PORT` changes the port).

1. Click **Check matches**. The page reads the project booking from Stellar Testnet. Receipt A still shows `40`, so it clears (Front row 1). B and C stay on hold, with two possible assignments.
2. Type `25` into receipt B and check again. All three clear.
3. Choose an **Offline synthetic** option to see the same rule without a network, including a swapped transaction result that holds everything.

You can also paste any other Testnet transaction hash that has 2 to 6 payment operations.

`npm run build` writes `dist/torn-stubs.html`, a single file that also works when opened directly from disk.

## Stellar Testnet proof

One transaction signed by the project's own Testnet burner, carrying three payment operations:

| Item | Value |
| --- | --- |
| Transaction | [`6bbed66c53d862578aee5fe797d393ca58f4b7990a3e1ca46ea991208b128186`](https://stellar.expert/explorer/testnet/tx/6bbed66c53d862578aee5fe797d393ca58f4b7990a3e1ca46ea991208b128186) |
| Account | [`GACKK2HDENPA4VECXTQU3ZZ4XIAFV5SFBJNUFVH64S32M6FA2BXX2UVR`](https://stellar.expert/explorer/testnet/account/GACKK2HDENPA4VECXTQU3ZZ4XIAFV5SFBJNUFVH64S32M6FA2BXX2UVR) |
| Ledger | 6403131 |
| Operations | 40, 25 and 30 XLM |

```sh
npm run verify:testnet
```

The command reads the transaction from Horizon Testnet, recomputes its hash from the envelope, verifies the burner's signature and the three successful results, then runs the same matcher the page uses and checks that only receipt A clears. `npm run verify:testnet -- --offline` checks the committed record in [`testnet/evidence.json`](testnet/evidence.json) without a network. Testnet is reset from time to time; after a reset the live check fails and the offline one still works.

## How it works

| File | What it does |
| --- | --- |
| [`src/match.mjs`](src/match.mjs) | Enumerates complete assignments and keeps the pairs common to all of them. Amounts are integer stroops. |
| [`src/horizon.mjs`](src/horizon.mjs) | Turns a Horizon Testnet transaction into payments. Refuses failed transactions and non-payment operations. |
| [`src/controller.js`](src/controller.js) | The page. |
| [`src/evidence.ts`](src/evidence.ts) | Offline presets: decodes unsigned XDR with the Stellar JavaScript SDK and accepts only the exact known envelope and result pair. |
| [`src/build.ts`](src/build.ts) | Inlines all of the above into one HTML file whose Content Security Policy allows connections to Horizon Testnet only. |

Stack: `@stellar/stellar-sdk` 17.4.0, strict TypeScript and plain JavaScript, Node's built-in test runner. The page itself has no dependencies.

```sh
npm run check
```

runs the type check and the tests. The page tests execute the exact shipped script against a small stand-in DOM and a fake Horizon.

## What is demo data, simulated or unfinished

- **Seat names and receipts are demo data.** Nothing about seats is on chain. The page assigns the venue's seat list to operation positions ([`testnet/order.json`](testnet/order.json)); receipt amounts are what the clerk types.
- **The demo booking is a self-payment.** One burner account plays both buyer and venue. Testnet XLM has no value.
- **A match is not proof of payment, identity or permission to enter.** The rule also assumes the loaded transaction holds every candidate payment.
- For any other transaction, receipts start blank and seats are named by operation number.
- The offline presets are synthetic unsigned XDR that was never submitted to a network.
- Memos and muxed account IDs are ignored. There is no receipt scanning, ticket issuing, venue integration or mainnet support.
- Screen-reader use has not been tested.

## Build record

Built during Stellar Hacks: Full Orbit by a solo entrant with AI assistance. `docs/` holds the planning and gate records; the older ones describe the first stage, which was private and offline only.

## License

[MIT](LICENSE)
