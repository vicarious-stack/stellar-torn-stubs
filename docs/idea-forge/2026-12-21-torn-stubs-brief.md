# Torn Stubs: Match torn receipts without guessing

## Problem

At the door, a venue clerk has three torn receipts and two disputed seat claims after the operation numbers became unreadable. Guessing can put the wrong guest in a seat; sending every receipt for review holds up the line.

## Solution

Torn Stubs helps a venue clerk match torn receipts to payments and flags only the pairs that stay the same in every valid assignment.

## Must-have demo features

1. Load one complete, curated rehearsal fixture: three torn stubs and three payment operations, decoded with the Stellar SDK from a synthetic envelope paired with its known corresponding successful result. The fixture supplies the fictional seat labels; XDR does not supply ticket or admission facts. Reject an unrecognized envelope/result pairing, including a swapped but successful result, before showing any clear status.
2. Use only surviving receipt attributes and one-to-one matches within that fixture. Mark a pair only if it appears in every valid complete assignment. Show the two alternatives for the held stubs; if the input is incomplete or no complete assignment exists, hold rather than clear.

3. Include held, fully resolved, and invalid-control fixtures: adding a genuinely distinguishing surviving amount can resolve an ambiguous rehearsal; equal amounts remain tied, and contradictory or incomplete inputs clear nothing. Results must not depend on row order. The main demo still uses one click.

## Target sponsor track(s)

Open, the sole Stellar Hacks: Full Orbit prize pool. Sponsor primitive: payment operations and transaction results in Stellar XDR.

## Judging criteria (published)

Working product 30 · Innovation 25 · Market fit 25 · Code quality 20. Ties go to the higher Working product score. The published event expects judges to build and run submissions and check on-chain references; this private rehearsal does not meet or claim those public requirements.

## Why it wins

[Nuweb’s published ticketing reconciliation workflow](https://learn.nuwebgroup.com/checkout-commerce/what-are-payment-settlement-and-reconciliation-in-ticketing) describes matching stable identifiers and handling exceptions. The narrow Innovation edge is visible when identifiers are missing: Torn Stubs can justify one unchanged receipt-to-payment match across both valid assignments while leaving the two swappable stubs on hold, a use of general matching techniques for ticket admissions that is not established by Nuweb’s published workflow. This is a workflow twist, not a claim of a new matching algorithm.

## Demo money shot

1. **Before (0–4 s):** The rehearsal screen shows three torn receipt rows opposite three fictional seat-linked payments. Only the first stub still shows its exact amount; the other two have the same surviving details, and all three are pending.
2. **One action (4–5 s):** The clerk clicks **Check matches** on that screen.
3. **After (5–14 s):** One stub is labeled **clear for admission in the rehearsal view** and its seat is highlighted. The other two stay visibly on hold together; a side-by-side view shows that their seats swap between the two valid assignments.

## Out of scope

No actual actors, guest or other personal data, real ticket scans, venue integration, live admission or entitlement, payment authorization, processing or settlement. No wallets, keys, accounts, external services, network calls or chain writes; no deployment, recording, publication or contest submission. No attempt to recover missing operation numbers or treat a synthetic result as proof of a paid ticket. No claim of venue adoption or public eligibility. A complete candidate set exists only because the rehearsal fixture defines it; real venues are not known to supply it. The SDK decoding check passes, but the promised screen and matching behavior are acceptance targets, not working-product evidence at this handoff.

## Feasibility notes for the architect

- Supplied Stellar SDF sponsor pack, Resources-tab version excerpt: “JavaScript SDK 17.4.0 (Node 22.12 or later).” Use the pinned SDK locally.
- The supplied feasibility receipt verified native SDK decoding of signature-free synthetic payment operation attributes, including repeated and unequal fields and exact stroops. The narrow API route is decoder-only: `xdr.TransactionEnvelope.fromXDR` for the operation, then the payment body’s destination, asset and integer amount; `xdr.TransactionResult.fromXDR` for the separately supplied result. The decoder receipt passed an unsigned synthetic envelope and separate synthetic success XDR with three positional entries; it did not test the matcher or establish automatic result-to-envelope pairing. Require a reproducible local fixture binding and test that replacing the corresponding result with a different successful result fails closed. Do not represent a fixture binding as network attestation.
- No contract address, deploy entry point, node endpoint or external dependency is needed. Supply the synthetic fixtures and already available SDK locally; no secret or third-party approval is requested.

## Assumptions

- assumed: hackathon = Stellar Hacks: Full Orbit, using the supplied judging and sponsor captures.
- assumed: target tracks = one open Stellar prize pool.
- assumed: team/build capacity = authorized autonomous build and review seats after brief review; no venue participation.
- assumed: builder skills = TypeScript and the pinned official Stellar JavaScript SDK; no assumption about the owner’s personal skills.
- assumed: risk appetite = safe-feasible, USD 0, local private rehearsal only.
