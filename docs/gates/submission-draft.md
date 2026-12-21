# Torn Stubs | private submission-format draft

**Internal only. Do not submit.** This is a factual pre-draft in the event's published requirements format, not a completed portal form. No account, identity, eligibility, publication, deployment, recording or submission is authorized. The actual portal fields beyond the supplied event snapshot are unverified.

| Field | Draft |
| --- | --- |
| Project | Torn Stubs |
| Event | Stellar Hacks: Full Orbit, organized by the Stellar Hacks team on behalf of the Stellar Development Foundation, hosted on DoraHacks. |
| Track | Open, the single Stellar prize pool; no separate sponsor bounty claimed. |
| Deadline | 2026-12-29 20:00 UTC (2026-12-30 01:30 IST), from the supplied snapshot. |
| Team | Solo + AI; no personal identity or account information in this draft. |
| One-liner | Torn Stubs helps a venue clerk match torn receipts to payments and flags only the pairs that stay the same in every valid assignment. |
| Stack | Strict ESM TypeScript; event Node baseline ≥22.12; exact verified local runtime Node v24.24.0 with native strip support, npm 11.21.3 and the official Stellar JavaScript SDK 17.4.0. Node's built-in runner and a standalone HTML artifact; no local host or external dependencies in the HTML viewer. |

## Description and demo

Torn Stubs is a local synthetic rehearsal for a clerk handling torn receipts without readable operation numbers. The approved design uses the official Stellar SDK to decode an unsigned synthetic payment envelope and a separately supplied result. The exact envelope/result bytes must match one known local fixture pair. Known receipt fields constrain complete one-to-one assignments; a match only clears if it is present in every valid complete assignment. The fixture supplies fictional seats and candidate completeness. Neither a local byte-pair check nor a synthetic successful result proves a payment, ledger activity, or an entitlement to enter.

In the planned default view, three stubs start Pending opposite three fictional seat-linked payments. One **Check matches** click is intended to highlight one rehearsal-only clearance while holding the other two stubs. Two side-by-side assignments show those two seats switching. The bundled **Fully resolved** case adds a distinguishing amount; **Invalid** substitutes a different, independently shape-valid successful result, which must fail the known-pair check and hold all three. No uploads, arbitrary input, actual admission, money movement, live data or contact with a venue. The matching and display remain prospective at this handoff.

## Clear run instructions

The approved plan includes the required `How to run` README heading and documents all setup without secrets. Once implemented, from the private repository with Node v24.24.0 and npm 11.21.3, set `P06_NPM_CACHE` to the supplied offline npm cache directory and run:

```sh
node tools/offline.mjs "${P06_NPM_CACHE:?Set P06_NPM_CACHE to the supplied offline cache directory}" &&
  mkdir -p dist &&
  node src/build.ts > dist/torn-stubs.html
```

Open the local HTML file and leave **Held** selected for the first click. No server, account, SDK install in the viewer, or wallet is needed. No install, build, product test or manual browser proof was run for this draft.

## Required artifacts and public limits

1. **Open-source repo, including full source and a clear README.** The published event requires a public GitHub, GitLab, or Bitbucket repository and lists its link as required. This project has only a private local bundle, so that requirement is not met.
2. **Something that runs on Stellar.** The event requires testnet or mainnet evidence, such as contract IDs or transaction hashes. This rehearsal has neither. Synthetic XDR never counts as a deployed address, ledger transaction, or successful contest proof.
3. **Clear run instructions.** The event requests setup, non-secret variables and a one-command demo in `How to run` in the README or an AGENTS.md file; a live link is also accepted. The local command above is the intended private witness, not a public, hosted, or contest-verifiable link.
4. **Demo video.** Optional under the event snapshot; recording, rendering, hosting, and upload remain outside this private campaign.

The only pending facts that may be populated from the authorized local build are the artifact and its checks:

TBD-post-build:portable offline HTML artifact path and SHA-256
TBD-post-build:verified private local build and test result

The following are field markers retained to make the public gap explicit. They are **not** tasks, instructions, or consent; these fields remain unresolved even if all private gates pass:

TBD-post-build:public repository URL
TBD-post-build:demo video URL
TBD-post-build:live demo URL
TBD-post-build:deployed Stellar contract address
TBD-post-build:verifiable Stellar transaction hashes

Sources: [supplied event facts](../resources/2026-12-16-stellar-hacks-full-orbit/event.md), [approved brief](../idea-forge/2026-12-21-torn-stubs-brief.md), [approved spec](../superpowers/specs/2026-12-21-torn-stubs-design.md), and [locked private campaign scope](../autopilot/2026-12-21-campaign-contract.md). No new portal lookup.
