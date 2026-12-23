# Torn Stubs — DoraHacks submission draft

Ready to paste. The entrant signs in to DoraHacks, fills the form and presses Submit; none of that has been done.

| Field | Value |
| --- | --- |
| BUIDL name | Torn Stubs |
| One-line summary | When receipts lose their operation numbers, clear only the seats that match in every possible assignment. |
| Event and track | Stellar Hacks: Full Orbit, open pool |
| Repository | https://github.com/vicarious-stack/stellar-torn-stubs |
| Stack | Stellar JavaScript SDK 17.4.0, Horizon Testnet, TypeScript, JavaScript, Node, one standalone HTML page |
| Demo video | [Captioned demo video](https://github.com/vicarious-stack/stellar-torn-stubs/releases/tag/demo-walkthrough) |
| Live link | None; runs locally with `npm ci && npm start` |
| Team | Solo entrant with AI assistance. Confirm profile details when filing. |

## Description

A group booking is often one Stellar transaction with one payment per seat. All the payments go to the same venue account, so a receipt that has lost its operation number and part of its amount no longer says which seat it paid for. Guessing seats the wrong guest.

Torn Stubs reads the transaction from Stellar Testnet and tries every one-to-one assignment of receipts to payments. It clears a receipt only if it lands on the same payment in all of them. The rest stay on hold, with the competing seat assignments side by side. Typing one more surviving amount shows the ambiguity resolving.

The whole product is one HTML file that may connect only to Horizon Testnet. Offline presets show the same rule on synthetic XDR decoded with the Stellar SDK, including a swapped result that is rejected.

Limits: seat names and receipts are demo data; the demo booking is a self-payment by a Testnet burner; a match is not proof of payment or permission to enter; no venue has used it.

## How to run

```sh
npm ci
npm start
```

Open http://127.0.0.1:4173 and click **Check matches**. Node 22.12 or later, no environment variables.

## Stellar Testnet evidence

- Transaction: https://stellar.expert/explorer/testnet/tx/6bbed66c53d862578aee5fe797d393ca58f4b7990a3e1ca46ea991208b128186
- Project account: `GACKK2HDENPA4VECXTQU3ZZ4XIAFV5SFBJNUFVH64S32M6FA2BXX2UVR`
- Re-check: `npm run verify:testnet`

No contract is deployed; the product uses classic payment operations.

[Event requirements](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/detail)
