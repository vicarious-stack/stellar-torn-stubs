<!-- readme-schema: R1-web-app v1 + event-overlay -->
# Torn Stubs

See which torn receipt still has one possible payment when the other seats can swap.

## Demo

Open the standalone HTML, leave Held selected, and click **Check matches** once. A clears in the rehearsal, B and C stay on hold, and the two complete assignments show how their seats swap. All three presets are synthetic and read-only.

## What it does

A venue clerk in this rehearsal has torn receipts without legible operation numbers. Instead of guessing at a seat, Torn Stubs tries every complete assignment consistent with the visible receipt details. It highlights only receipt/payment pairs that agree across every assignment. This is not proof of payment or permission to enter.

## Quickstart

If you already have `dist/torn-stubs.html`, open it as a local file; it needs no server, SDK or internet. To assemble that file from this private checkout, follow **How to run** below.

## Built at Stellar Hacks: Full Orbit

A solo + AI private local rehearsal for the one Open pool. The work in this repository is the synthetic receipt matcher and offline interface. There is no deployed Stellar transaction or contract, public repo, registration, video, or submission attached to it.

## How it works

Node uses the pinned official SDK to read a known unsigned synthetic payment envelope and its separately supplied result. Both exact byte sequences must match one trusted record in the committed fixture registry. This is a local allowlist, not independent Stellar or venue evidence. Seat annotations are only in the fixture. The generated page computes the matches on click; it does not recite precomputed outcomes.

## Tech stack

Node v24.24.0 native strip mode, strict ESM TypeScript, `@stellar/stellar-sdk` 17.4.0 and Node's built-in test runner. No extra browser dependency or static compiler is needed. The presence of strict configuration is not a claim that a separate TypeScript typechecker was run.

## Run locally

| Input | Purpose |
| --- | --- |
| `P06_NPM_CACHE` | Path to the authorized, preseeded offline npm cache copied or supplied with this private build environment. Set it to your own corresponding local path; it is not a secret. |

The lock file is committed. Install is explicitly cache-only, lifecycle scripts disabled and user/global npm configs excluded. If you don't have the cache, use the already-generated HTML rather than attempting a network install. No credential or Stellar account is needed.

## How to run

From the repository root, with Node v24.24.0 and npm 11.21.3 available, define `P06_NPM_CACHE` as above, then run:

```sh
# node tools/offline.mjs <cache-dir> -> npm-ci-offline
# node src/build.ts -> standalone HTML on stdout
node tools/offline.mjs "${P06_NPM_CACHE:?Set P06_NPM_CACHE to the supplied offline cache directory}" &&
  mkdir -p dist &&
  node src/build.ts > dist/torn-stubs.html
```

Open `dist/torn-stubs.html` as a local file. Run `node --test test/*.test.*` after offline preparation to repeat the local checks. The generated-artifact event harness does not replace real browser QA. Optional manual check in an authorized existing browser: use the keyboard to check Held; read A's clearance and the side-by-side B/C swap; change to Fully resolved and Invalid, verify Pending resets and then check both; finally switch back to Held and check Pending again. No browser install or server is required.

## Roadmap

No collection of live receipt data, actual venue validation, payment proof, or real entry is planned in this private build. A real workflow would first need independent confirmation that the candidate set is complete.

## License

Private source; no public license or permission to redistribute is granted here. Third-party dependencies retain their own licenses.
