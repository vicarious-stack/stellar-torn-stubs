# Torn Stubs | private gate inventory · 2026-12-21

**Disposition: no external dependency, no runnable preflight gate, no human action.** The offline receipt-assignment rehearsal uses curated unsigned XDR and the supplied SDK; it needs no identity, account, endpoint, funds, key, contract, remote repository or live Stellar data. Inventory only, Stages 1–3. No gate was attempted. The local project build is a different seat's job and is not attested here.

## Access and declared tasks

The preflight access card was reviewed in this session before classifying gates. Row 5 (authenticated browser), 6 (device/computer use), 7 (inbox), 8 (wallet/extension) and 15 (cross-session secret store) are each **ungranted; not probed; not passed**. No fallback probe or setup. The only working surface used was an isolated clone of the supplied local Git bundle and the scoped kit files; no network sync or push.

All six manifest tasks are pending, with `human_gate: false` and no `gate_profile`: 1 pins the offline runtime; 2 matches complete assignments; 3 creates local unsigned fixtures; 4 checks the exact known XDR pair; 5 assembles the standalone page and exercises its click behavior locally; 6 documents local reproduction. Reading their task contracts does not execute their tests. No declared human gates; all rows below are implicit or explicitly excluded classes. The runsheet's Episode 4 release supersedes the older waiting-for-release snapshot; neither records an open human blocker.

## Implicit gates

Tiers describe capability, not permission. B identifies a missing interface or access; C is reserved for the person or forbidden outright. No row has both permission and granted access, so none is Tier A here. A tool named below is an **unused, counterfactual** interface, not a request to connect it. “Declined” records the existing lock, not a decision requested today.

| Gate | Tier | Pass | Tool plan | Human moment | Risk note | Status |
|---|---|---|---|---|---|---|
| Create a burner wallet | B: no wallet access | preflight | None; Stellar CLI wallet/keystore interface not authorized | None requested; no wallet needed | Would create signing material | Declined (§12) |
| Install or enable wallet extension | B: no granted device | preflight | None; native computer-use and browser extension manager ungranted | None; no install | Changes device and exposes wallet surface | Declined (§12) |
| Claim testnet funds | B: no funded-account/faucet access | preflight | None; Stellar Friendbot faucet interface unused | None; no funded account needed | Creates network-visible activity | Declined (§5, §12) |
| Provider account, RPC, indexer or API key | B: no provider access | preflight | None; provider dashboard/browser, inbox and OS secret store ungranted; no secret variable required | None; no signup or identity check | Account, terms and secret-handling exposure | Declined (§5, §12–13) |
| Testnet deployment, signing or on-chain proof | B: no authorized signing interface | closing | None; Stellar CLI, signing wallet and Stellar RPC not used; no deploy entry point | None; local build does not require deployment | Broadcast changes ledger state; invented IDs would mislead | Declined (§12) |
| Use main wallet/mainnet, move real money or pay | C: hard floor | closing | None; no wallet, payment interface or signing tool | No person action permitted within campaign | Irreversible funds or identity exposure | Declined (§5 and hard floor) |
| Publish full source, push private history or change repo visibility | B: no authorized code host | closing | None; local Git bundle only, no Git remote, GitHub CLI or host account | None; keep it private | Exposes project and potentially history | Declined (§7, §12) |
| Host a live demonstration | B: no authorized host | closing | None; no hosting dashboard, hosting CLI or public endpoint | None; local HTML only | Public disclosure; a live link alone would not supply chain proof | Blocked: private-only scope (§2, §7, §10) |
| Record/render or upload the optional demo video | B: no authorized media/host surface | closing | None; Step 2.5 demo-studio, not Gate Concierge; no recording or video-host uploader | None; optional and switched off | Could publish private material | Declined (§8–10, §12) |
| Fill the DoraHacks form or create a portal draft | B: no authorized portal session | closing | None; DoraHacks browser form not opened; existing local Markdown draft only | None; no login or form fill | Entering private content can transmit it before submission | Declined (§11) |
| Submit the event entry | C: irreversible disclosure withheld | closing | None; DoraHacks Submit control not opened or used | None; do not hand off or ask for a click | Public entry, publicity/license terms, unmet requirements | Declined (§11) |
| Winner-only verification, tax/payee details or payout | C: identity and funds are human-only | closing | None; no Didit, tax form, payee address or account access | None; no entry or award, not a current dependency | Government ID, tax information and real funds | Blocked: inapplicable and outside hard floor |

## Published requirements versus this private rehearsal

- **Public source and README:** the event requires a public GitHub, GitLab or Bitbucket link with full source and a clear README explaining the audience, behavior, operation and mocked/unfinished parts. A local Git bundle is not that link.
- **Runs on Stellar:** judges need a verifiable testnet or mainnet contract ID or transaction hashes. The offline SDK and synthetic envelope/result pair are neither deployment nor payment/ledger evidence. None provided.
- **Runnable instructions:** setup steps, non-secret variables and a one-command demo in a README `How to run` section or AGENTS.md, or a live link. A private draft describes the proposed command; the local README/build and artifact verification remain pending at this snapshot. No public runnable artifact or hosted link is claimed.
- **Optional video:** no URL; not an unmet mandatory requirement and not a Concierge deliverable. No registration, personal eligibility check, award or submission is claimed. The central **private submission-format draft** remains unchanged; completion of local work cannot resolve its public placeholders.

**Order:** no external action precedes or follows this inventory. The separate build seat may verify its local prerequisites and work on the six authorized local tasks. Keep public repository, chain proof, live hosting and all portal/media paths parked. No closing pass, Stage 4, user prompt or grant request.

Evidence: [lock](../autopilot/2026-12-21-campaign-contract.md), [manifest](../superpowers/manifest.json), [brief](../idea-forge/2026-12-21-torn-stubs-brief.md), [design](../superpowers/specs/2026-12-21-torn-stubs-design.md), [supplied event snapshot](../resources/2026-12-16-stellar-hacks-full-orbit/event.md), [private draft](submission-draft.md), [runsheet](../guide/2026-12-21-stellar-hacks-full-orbit-runsheet.md). Source bundle head: `9dd8971c9edf8f2a250daa5a68aa27484c45bfcb`.

## Public release pass · 2026-12-23

The owner authorized, for this repository: one new Testnet-only burner key funded by Friendbot and used to send Testnet transactions; making the repository public after it passes tests and a secret scan; adding an MIT license. This section supersedes the "Declined" rows above for those three items only. Mainnet, real funds, KYC, DoraHacks sign-in, form filling and Submit remain not authorized.

| Gate | Tool | Status |
| --- | --- | --- |
| Create the Testnet burner | Stellar CLI 30.0.1, OS secure store, alias `full-orbit-torn-stubs` | Done. `GACKK2HDENPA4VECXTQU3ZZ4XIAFV5SFBJNUFVH64S32M6FA2BXX2UVR` |
| Fund it | Friendbot via the Stellar CLI | Done |
| Send the three-payment booking | Stellar CLI `tx new payment`, `tx op add payment`, `tx sign`, `tx send` | Done. `6bbed66c53d862578aee5fe797d393ca58f4b7990a3e1ca46ea991208b128186`, ledger 6403131; re-checked by `npm run verify:testnet` |
| Secret and personal-data scan of the full history | Pattern search over `git log --all -p` | Done. No keys, tokens or personal data; authors are placeholder `.invalid` addresses |
| Publish the repository | GitHub CLI, approved by the owner in chat | Done 2026-12-23. https://github.com/vicarious-stack/stellar-torn-stubs is public; an anonymous clone passed `npm ci`, `npm test` and `npm run verify:testnet` |
| DoraHacks form and Submit | Owner | Not done; held by the owner |
