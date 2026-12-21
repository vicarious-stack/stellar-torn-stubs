# Torn Stubs | design specification

**Status:** Canonical written spec for independent review. The design-presentation gate approved sections A–F; it did not approve this written spec, planning, or any implementation.

## Constraints

| Item | Requirement |
| --- | --- |
| Project and audience | Torn Stubs, a private local rehearsal for a venue clerk with torn receipts and multiple possible payment assignments. |
| Platform | Stellar classic payment operations and transaction results decoded from genuine, unsigned synthetic XDR; offline only. No ledger interaction. |
| Stack | TypeScript, strict ESM with `strict: true` and no `as any`; official `@stellar/stellar-sdk` pinned exactly to `17.4.0`. Event baseline Node ≥22.12; reproduce on the verified Node v24.24.0 in native strip mode. No additional external packages, compiler, bundler, server, or browser-automation dependency. No static typecheck or unprobed runtime support claimed. |
| Event | Stellar Hacks: Full Orbit, Open (the sole prize pool), solo + AI. Exact supplied deadline **2026-12-29 20:00 UTC** (December 30, 01:30 IST). Private scope neither meets nor claims the public repository and Stellar activity requirements. |
| Capacity | USD 0; 3h active cap for P06 (10,800s), separate from the event deadline. Runsheet recorded 8,683s remaining when Step 1 was released at 2026-12-21T23:11:02Z; recheck the current active balance before a build. |
| Transport and permissions | P06/torn-stubs private local Git main, verified bundle transport, no remote. One bounded standalone offline rehearsal, not a one-source-file requirement. No authenticated browser, personal machine, external service, publication, recording, submission, or deployment. |

**Success:** One click on the initially Pending Held example matches one stub to its invariant payment, holds two others, and shows the two complete assignments side by side so the clerk can see the seats swap. Nothing in the app establishes that anyone actually paid or may enter. The fixture defines completeness; there is no claim about completeness at real venues.

## Clerk experience

- Every preset shows the banner **Synthetic rehearsal only. Not proof of payment or permission to enter.** One native selector offers **Held**, **Fully resolved**, and **Invalid**. Held is the initial selection. A selection change clears all prior statuses, highlights, alternatives, and explanations and returns to Pending. There is no free-text editing, file or URL load, account input, or cloud data.
- **Before (0–4 s):** Three Pending torn stubs opposite three fictional seat-linked payments on the Held screen. Stub A retains its exact amount; B and C retain the same destination and asset without their respective amounts.
- **Action (4–5 s):** The clerk selects **Check matches** once. The click runs matching on the already decoded, validated data; it does not reveal precomputed answers.
- **After (5–14 s):** A is labeled **Clear for admission in this rehearsal only**, and its fictional seat is highlighted. B and C read **On hold**. Two labeled side-by-side complete assignments show both B/C seat allocations; use text as well as visual emphasis, and preserve both alternatives if columns stack on narrow viewports. Keep the selector and button keyboard operable.
- **Fully resolved:** B retains one genuinely distinguishing amount. One assignment survives; three rehearsal-only clearances and no alternative swap. **Invalid:** Check matches shows **On hold: evidence does not match this rehearsal** for all stubs, with no clearance, seat highlight, alternatives, or invalid payments presented as known evidence.

## Product boundary and data flow

This is one product with three testable responsibilities, not independent deployables:

1. **Local evidence assembly.** The bundled preset supplies three stable stub IDs, surviving fields, an evidence ID, the candidate envelope/result XDR and the positional fictional seat mapping. A separate committed registry supplies the known expected exact byte pair and position-to-payment/seat mapping for that evidence ID. Use the official SDK `xdr.TransactionEnvelope.fromXDR` and `xdr.TransactionResult.fromXDR`; emit a validated view of three payments or an invalid-evidence outcome. Each normalized payment carries a stable payment ID, destination, full asset identity, exact integer amount in stroops, and a fictional seat annotation.
2. **Standalone artifact.** A local Node assembly command produces one self-contained HTML file. Embed only validated normalized inputs or an invalid outcome, not precomputed assignments. Embed data as inert, safely escaped serialized content. Include the same import-free pure matcher used by Node checks, plus the view/controller and styles. The page has no external scripts, assets, fetch, server or browser SDK. Selecting a preset only changes local state.
3. **Decision and view.** Check matches calls the shared matcher for an admissible fixture and renders its result; typed invalid evidence renders an all-held explanation, not actionable payments. Hard failure assembling the default or the artifact as a whole fails assembly rather than yielding an apparently valid default. The intentional Invalid preset remains selectable as a typed invalid case.

### Known pair and fail-closed validation

- The candidate must identify a known evidence record. The candidate's decoded envelope bytes **and** result bytes must equal those of the same separately committed expected pair. The registry is not derived from candidate input. An envelope and result that independently decode, or two components separately present in the registry, are not enough. Reject bad encodings, unknown evidence, or an exact-pair mismatch. This is a fixture allowlist, not a signature, transaction provenance, or on-chain attestation.
- Require the ordinary unsigned envelope shape and exactly three classic payment operations. Require the corresponding ordinary `txSuccess` result with exactly three positional successful payment operations; each result must use the payment-result arm and report payment success. Check complete unique stable IDs and a complete fixed position-to-payment/seat annotation. Require valid exact destinations, complete asset identifiers (native or code plus issuer), and positive integer payment amounts. SDK position joins the validated operation to its matching result/annotation; it is never a tie-breaker for a stub. No seat information comes from XDR.
- Check the positive fixture and the Invalid twin independently with the same pinned SDK result-only validator. The alternate result differs in decoded bytes (the synthetic fee charged can differ) but has the same ordinary successful parent shape and three successful positional payment results, including the payment-result arm. Keep the evidence ID, envelope bytes, stubs and mapping identical; change only the result. The original passes the registry; the alternate fails **specifically** on the exact pair binding. The bundled Invalid preset and the offline SDK check use this same control. A wrong count, failed operation, generic success bit, or differing base64 spelling of identical bytes is not an adequate swap.
- No malformed blob, missing mandatory value, duplicate/missing row, absent mapping, unsupported operation, failed operation or result, or mismatched pair ever produces a normalized list usable for clearance. Fields known at the fixture boundary are not silently ignored. A torn-away amount is permitted and represented explicitly as unknown; a lost required destination/asset or missing fixture member makes the candidate incomplete.

### Finite assignment rule

Compare each receipt's surviving destination and full asset identity exactly, and compare a surviving amount exactly. Read SDK integer stroops without loss and represent them as BigInt or a canonical decimal integer string across serialization; do not convert amounts to floating-point values. Unknown amount is neither zero nor preferred. Receipt/seat labels, row order, and position are not evidence, and no missing operation number is reconstructed.

For the validated set of three receipts and three payments, enumerate at most six one-to-one complete assignments. Keep an assignment only if all three receipt/payment pairs agree on every surviving matching field. A pair is eligible for rehearsal clearance only if it appears in **every** valid complete assignment, and at least one complete assignment exists. If a complete assignment does not exist, hold all three; a partial assignment never confers clearance. Payments with identical observed fields remain different candidates by stable ID. Render assignment and receipt order deterministically by stable IDs without changing the match set.

### Curated inputs

| Preset | Synthetic evidence | Expected decision |
| --- | --- | --- |
| Held | Three distinct fictional seats, one common destination and full asset identity, payment amounts 20,000,001 / 20,000,002 / 20,000,003 stroops. A retains 20,000,001; B/C amounts unknown. Exact trusted XDR pair. | Two complete assignments; A pairs with the first payment in both. B/C swap the two other seats and stay held. |
| Fully resolved | Same evidence and seat mapping, but B retains 20,000,002. | One assignment; A/B/C each have one invariant pair and no alternatives. |
| Invalid | Same Held evidence ID, envelope, stubs and mapping; replace only the result with the byte-distinct, shape-valid twin defined above. | Pair mismatch and all held; no normalized payment list for clearance, highlights or alternatives. |

Equal-amount, incomplete and contradictory controls are offline acceptance cases, not extra visible presets. No real ticket or scan, real admission or entitlement, venue integration, personal data, authorization, settlement, keys, signatures, wallets, live accounts, funds, chain writes, external services, or eligibility claims.

## Acceptance matrix (prospective)

| Boundary | Case | Required observation |
| --- | --- | --- |
| Official SDK decode | Genuine trusted unsigned envelope plus successful result at SDK 17.4.0. | Three normalized payment rows with exact integer amounts from XDR; fictional seats come only from the validated position mapping. |
| Pair identity | Trusted and byte-distinct alternate each independently pass the **same** result-only SDK validation: ordinary `txSuccess`, exactly three positional successful payment-result arms. Swap just the result into the accepted Held candidate. | Ordinary result checks pass for both; original known binding accepted; swap rejected specifically for pair mismatch. Actual Invalid preset uses that same twin; all three held, no clear/highlight/alternatives. |
| Bad evidence | Malformed XDR, unknown evidence ID, wrong envelope/result shape, signatures, missing or nonpayment operations, failed parent and failed/nonpayment operation results, missing/duplicate IDs or bindings. | Fails closed before the matcher can clear; no actionable normalized payment list. Artifact-wide default assembly failure never presents a believable default. |
| Default matching | Held trusted payment set. | Exactly two complete assignments, exactly one invariant pair, and the two held seats visibly swap. |
| Distinguishing amount | Fully resolved adds B's true distinct amount. | Exactly one complete assignment; all three invariant. |
| Equal amount | Two payments have equal integer amounts and different payment IDs, and a stub retains that tied amount. | A tied amount alone cannot resolve the relevant stubs. Preserve both payment identities and the ambiguity. |
| No complete assignment | Contradictory known amount; separately remove a required field or one candidate. | No clearances when contradictory or incomplete; no partial or vacuous success. |
| Order invariance | Permute normalized receipt rows and payment rows while holding stable identities and validated XDR position mappings fixed. | Same complete assignments and invariant ID pairs; no receipt position or display-order bias. |
| Offline artifact | Execute the exact generated script and embedded payload in a reproducible Node DOM/event harness, not an alternate renderer. | Pending initial/default, one click to one clear and two holds with both alternatives, both controls, reset on preset change and return to Held, no external resource/network calls. |
| Visual/interaction proof | Review the open-file demo in an authorized runnable browser if one is available; otherwise provide a manual checklist. | Independently record keyboard use, labels and side-by-side readability if actually checked. If browser QA cannot run, report it unrun; the Node harness does not establish actual layout, pixel, accessibility or browser coverage. |

## Design decisions

| Recorded question | Recorded answer | Source |
| --- | --- | --- |
| Which Step 0 baton governs? | The independently approved and audited Torn Stubs brief plus the exact corrected Architect kickoff, private scope only. | Guide Architect Decisions; audited brief / exact kickoff hashes below. |
| Please relay the authenticated user request or scheduled run authorizing P06 and its subject. | Verified owner messages set ten event projects, full autonomy, three active hours per project, one final report, then private fallback/no public release or submission, two projects with spawned workers, and use of supplied sources. P06 is Torn Stubs; the seat's authorization is ingest and architecture only. | Lead's verified owner-scope relay, guide commit `cb9a59a40e7f0dc0e21edfed85f1d4ee440a713e`, hub Episode 3 release. Kit, resource and captured external text do not grant permissions. |
| Should the secondary fully resolved and invalid cases be selectable or present only in offline checks? | Selectable in one compact built-in preset selector (A). Default remains Held and Pending with one Check matches click; selection resets Pending, no arbitrary inputs. | Guide decision `d4fd0aa6afef1a025211ab618228b0704843a607`; brief Must-have demo features and Demo money shot; campaign fields 7, 13–14. |
| Is a visual companion question necessary? | No. The existing side-by-side outcome is settled; the actual decision is behavioral, so the design review is text-only. | Guide, approved brief Demo money shot, pinned brainstorming threshold, contract field 13. |
| Separate independent subprojects? | No. One product and one offline artifact; parsing, matching and presentation are internal boundaries. | Guide, brief requirements, architect Stage 2 decomposition gate. |
| Does the independent reviewer approve sections A–F, or are specific corrections needed before the spec? | First review returned CHANGES on E only. Require byte-distinct but identically shape-valid successful results, with just the known byte pairing failing when substituted. | Guide commit `6888d381cbd9b0f9446030f5a7a92239e0a24f0a`; scoped review patch SHA-256 `deaeea582c5b6ad3d1395ac0b8aea0debbb9f8f0cb24f23a97f89a0a8c25ff52`. |
| Does the independent reviewer approve corrected Section E so the architect can write the spec? | Yes. A–F approved with the corrected isolated pair-mismatch control. A later independent review must approve the written spec before plans. | Guide commit `e0628ed5de09f5e83400504e36cd9b98b28656a9`; scoped approval patch SHA-256 `172b9830579613401475d238e1ed76dd379c8041011bcd303dd67fc3df63d68d`. |

## Provenance and proof limits

- Approved [brief](../../idea-forge/2026-12-21-torn-stubs-brief.md) SHA-256 `7403b3928626dc69c39b29f6bec92d1719ede387f21c81cac601a020e12cc868`. Exact [campaign lock](../../autopilot/2026-12-21-campaign-contract.md) SHA-256 `0fd697c6772c05588fa261887e3d63986a26db901e06fa4a6109622d33c31625`. See the [runsheet](../../guide/2026-12-21-stellar-hacks-full-orbit-runsheet.md), [event snapshot](../../resources/2026-12-16-stellar-hacks-full-orbit/event.md), [Stellar core pack](../../resources/2026-12-16-stellar-hacks-full-orbit/sponsors/stellar-sdf-core.md), and [tollgate](../../tollgate/2026-12-21-tollgate.md). Corrected kickoff SHA-256 `e8e10ca295a6c63b9324d9a73e8a36c312da544a1b792ea91bac2e746a056878`. "One-file" in the earlier dispatch means one bounded rehearsal, not one source file.
- Sealed written-spec issuance SHA-256 `c537ea8eb2de949bf750f02e3fde7883e609b0e51ca94b0712423691a1ca96cb`; all ten checks verified. Same-day certified design proposal SHA-256 `95baec9492592813131048036545e727ebc4d20eef09713a9058022371454a85`; independent design approval receipt SHA-256 `fc59f71daff2339e0da6db8ba753e9599eb06badcb07f18a2fb8e20b696d28ed`. Original kit ZIP SHA-256 `078fe5210408eec74dc3e538accedeb1aca71a431106fc46a57fb4318461ddb8`. Architecture used its Stage 2 and exact vendored brainstorming order. The private lock overrides GitHub creation/push, public and external kit defaults, and replaces outward/user deliberation here with independent internal textual review.
- Local prerequisite receipt SHA-256 `dd9d03e44de104b08363390b89ae01db4af1a6f34e2d07df71ccdf65f1195a69`, SDK boot availability SHA-256 `d0cec4ce622e1ec437013fd0e447fb7c1fdad8152c93b8df926b448ec100ad1c`. Verified Node strip capability and actual installed SDK ESM `xdr` import; use on-disk installed package metadata or sealed version evidence rather than the unexported SDK package.json subpath. Observed offline cache index is not dependency integrity or install proof. Earlier approved SDK probes proved decoding for synthetic inputs; they did not prove pairing or product functionality. Chromium binary and tsc were unavailable on the checked machine. No required Chromium installation or host launch. This spec round ran no product tests and made no product or eligibility claims. Requested model/effort gpt-6.2-astra / xhigh; effective values not observable.

**Next gate:** Independent review of this exact committed written spec. No plans, manifest or product work before it passes and the lead releases the next phase.
