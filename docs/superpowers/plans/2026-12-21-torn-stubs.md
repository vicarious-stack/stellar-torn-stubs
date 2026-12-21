# Torn Stubs Implementation Plan

**Goal:** Build one offline rehearsal whose first click computes one invariant receipt/payment pair and exposes both possible assignments for the two held stubs.
**Architecture:** Prepare deterministic, genuine XDR snapshots and validate their known local pair in Node. Embed normalized inputs, a single pure solver and a clerk-facing controller into one local HTML file; the button runs the solver, not a canned result.
**Tech Stack:** TypeScript strict ESM, JavaScript-compatible shared ESM matcher, Node v24.24.0 native strip (event baseline ≥22.12), npm 11.21.3, @stellar/stellar-sdk 17.4.0, node:test.
**Source spec:** docs/superpowers/specs/2026-12-21-torn-stubs-design.md

I'm using the writing-plans skill to create the implementation plan. Approved spec SHA-256 `23fc198cc103f2c266488817322faa4f3a8edbde7d591a78284e3829a34a9083` on dispatch base `2aec40898d47378f7df716bb5743bcb5b3bd72fb`. Stage 3 issuance `f2f66e294271f83bead9e4947ebf631cc6cc9aeed8ab0ea2bc0af57e3558434b`; ten sealed inputs matched. Effective seat model/effort is not exposed. The source pack sets the open pool/deadline; the private lock overrides all public/deploy gates and the kit's stock handoff. No execution or test result is claimed here.

**Revision 1:** Correction-only issuance `23e145a88bd27b5a7977edd48de63d618fbab16706e95e5011d537c80cab7981` (all eight sealed inputs verified), base `c274820a1171b0323fe28c1e76cdb905dd76b9ec`. The independent finding receipt `435dcaef4a00f336d1f5de56f4bc5e52ef5dd04da26e1fe3cd8a82a91dba897c` reviewed prior plan SHA-256 `8261712311bd8ff97c6058d3628ff878622d8ae537dc9a3b08080b1ee47073ce`. This revision fixes pinned-SDK destination bytes, validates credit issuers, and renders stable receipt order; it also declares both roots' empty Requires sets. Design, six tasks, and quoted scopes are unchanged. Nothing in the plan was executed; independent re-review precedes any manifest.

**File map:** Task 1 pins and prepares the private runtime. Task 2 supplies the shared decision engine. Tasks 3–4 supply deterministic committed snapshots and the SDK evidence adapter. Task 5 produces and exercises the stand-alone page. Task 6 covers reproduction and review limits. Each prospective command runs at repository root; no key, deploy, money, browser installation, network or user action is a task.

---

### Task 1: Establish the exact offline runtime

**Files:**
- Create: `package.json`
- Create: `package-lock.json`
- Create: `tsconfig.json`
- Create: `tools/offline.mjs`
- Create: `tools/offline-user.npmrc`
- Create: `tools/offline-global.npmrc`
- Test: `test/runtime.test.mjs`
- Modify: `.gitignore`

**Effort:** medium
**Model tier:** standard
**Provides:** `node tools/offline.mjs <cache-dir> -> npm-ci-offline`
**Requires:**

- [ ] **Step 1: Write the failing runtime configuration test.** Create `test/runtime.test.mjs`.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {xdr} from '@stellar/stellar-sdk';

test('strict ESM and local installed official decoder match the seal', () => {
  const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
  assert.equal(process.version, 'v24.24.0');
  assert.equal(process.features.typescript, 'strip');
  const lock = read('../package-lock.json');
  assert.equal(createHash('sha256').update(lock).digest('hex'),
    '9676541d14184d3b805c1f62c235ca0d42a875aa635e442484fad597bf612b2f');
  assert.equal(JSON.parse(lock).packages['node_modules/@stellar/stellar-sdk'].version, '17.4.0');
  assert.equal(JSON.parse(read('../node_modules/@stellar/stellar-sdk/package.json')).version, '17.4.0');
  const pkg = JSON.parse(read('../package.json'));
  assert.equal(pkg.type, 'module');
  assert.equal(pkg.dependencies['@stellar/stellar-sdk'], '17.4.0');
  assert.equal(JSON.parse(read('../tsconfig.json')).compilerOptions.strict, true);
  assert.equal(typeof xdr.TransactionEnvelope.fromXDR, 'function');
  assert.equal(typeof xdr.TransactionResult.fromXDR, 'function');
  assert.ok(read('../.gitignore').split('\n').includes('dist/'));
  assert.equal(read('../tools/offline-user.npmrc').trim(),'# No user npm settings');
  assert.equal(read('../tools/offline-global.npmrc').trim(),'# No global npm settings');
  const usage = spawnSync(process.execPath, ['tools/offline.mjs'], {encoding:'utf8'});
  assert.equal(usage.status, 2);
  assert.match(usage.stderr, /Supply the authorized offline cache directory/);
});
```

- [ ] **Step 2: Confirm red on the unprepared checkout.**
  Run: `node --test test/runtime.test.mjs`
  Expected: FAIL with the SDK missing before bootstrap (or missing package-lock on an already SDK-prepared worktree).

- [ ] **Step 3: Add exact project files.** Create `package.json` and `tsconfig.json` respectively.

```json
{"name":"stellar-queue-sdk-probe","version":"1.0.0","private":true,"type":"module","dependencies":{"@stellar/stellar-sdk":"17.4.0"}}
```

```json
{"compilerOptions":{"strict":true,"module":"NodeNext","moduleResolution":"NodeNext","noEmit":true,"allowImportingTsExtensions":true,"target":"ESNext"},"include":["src/**/*.ts"]}
```

  This npm name matches the sealed lock root; the product is still Torn Stubs. Copy the **entire** sealed lock into `package-lock.json` via this exact prospective command. No package resolution or lock rewriting.

```sh
source_lock=/workspace/shared/stellar-queue-9697c6fd/projects/P06/step1/dispatch/architect-plan/preseeded-sdk-lock.json
printf '%s  %s\n' 9676541d14184d3b805c1f62c235ca0d42a875aa635e442484fad597bf612b2f "$source_lock" | sha256sum -c - && cp -- "$source_lock" package-lock.json
```

  Append this exact line to the existing `.gitignore`:

```gitignore
dist/
```

- [ ] **Step 4: Implement the private offline package preparation.** Create `tools/offline-user.npmrc` and `tools/offline-global.npmrc` with the respective literal lines below, then create `tools/offline.mjs`. Do not read any inherited npm configuration.

```ini
# No user npm settings
```

```ini
# No global npm settings
```

```js
import {spawnSync} from 'node:child_process';
import {readFileSync, statSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

if (process.argv.length !== 3 || !statSync(process.argv[2], {throwIfNoEntry:false})?.isDirectory()) {
  console.error('Supply the authorized offline cache directory as the only argument.');
  process.exit(2);
}
const lock = readFileSync(new URL('../package-lock.json', import.meta.url));
if (createHash('sha256').update(lock).digest('hex') !==
    '9676541d14184d3b805c1f62c235ca0d42a875aa635e442484fad597bf612b2f') {
  console.error('The project lock does not match the sealed offline copy.');
  process.exit(2);
}
const ran = spawnSync('npm', ['ci','--offline','--ignore-scripts','--no-audit','--no-fund',
  '--userconfig',fileURLToPath(new URL('./offline-user.npmrc',import.meta.url)),
  '--globalconfig',fileURLToPath(new URL('./offline-global.npmrc',import.meta.url)),
  '--update-notifier=false',
  '--cache',resolve(process.argv[2])], {
  cwd:new URL('../', import.meta.url),
  env:{PATH:process.env.PATH || '/usr/bin:/bin'},
  stdio:'inherit'
});
if (ran.error) console.error(ran.error.message);
process.exit(ran.status ?? 2);
```

- [ ] **Step 5: Run to confirm green.**
  Run: `node tools/offline.mjs /workspace/shared/stellar-queue-9697c6fd/toolchain/npm-cache && node --test test/runtime.test.mjs`
  Expected: PASS, one test; Node native strip and the on-disk SDK pin verified. If offline cache cannot reproduce it, return the exact bootstrap error; no network retry.

- [ ] **Step 6: Commit (kernel-performed — no agent runs this).** The orchestrator reruns the gate and scopes the commit.
  Message: `build: pin the private offline Torn Stubs runtime`

---

### Task 2: Compute agreement across all complete assignments

**Files:**
- Create: `src/match.mjs`
- Test: `test/match.test.mjs`

**Effort:** high
**Model tier:** standard
**Provides:** `match(stubs, payments) -> {kind, assignments, clear}`
**Requires:**

- [ ] **Step 1: Write the failing matcher tests.** Create `test/match.test.mjs`.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {match} from '../src/match.mjs';

const stubs = [['A','20000001'],['B',null],['C',null]].map(([id, amount]) =>
  ({id,amount,destination:'synthetic-destination',asset:'native'}));
const payments = ['20000001','20000002','20000003'].map((amount, i) =>
  ({id:'P'+(i+1),amount,destination:'synthetic-destination',asset:'native',seat:'Seat '+i}));
const pair = (stubId,paymentId) => ({stubId,paymentId});
const expectHeld = {kind:'matched',
  assignments:[[pair('A','P1'),pair('B','P2'),pair('C','P3')],
               [pair('A','P1'),pair('B','P3'),pair('C','P2')]], clear:[pair('A','P1')]};
const permutations = ([a,b,c]) => [[a,b,c],[a,c,b],[b,a,c],[b,c,a],[c,a,b],[c,b,a]];

test('one invariant pair, two full assignments, all 36 order permutations', () => {
  for (const s of permutations(stubs)) for (const p of permutations(payments)) {
    assert.deepEqual(match(s,p), expectHeld);
  }
});
test('a distinguishing amount resolves; a tied amount does not', () => {
  const resolved = stubs.map(s => s.id === 'B' ? {...s,amount:'20000002'} : s);
  assert.deepEqual(match(resolved,payments), {kind:'matched',
    assignments:[expectHeld.assignments[0]], clear:expectHeld.assignments[0]});
  const equal = payments.map(p => p.id === 'P3' ? {...p,amount:'20000002'} : p);
  assert.deepEqual(match(resolved,equal), expectHeld);
});
test('exact integers, full asset identity and known destination constrain edges', () => {
  const a = '9007199254740993';
  const b = '9007199254740992';
  const large = payments.map((p,i) => ({...p,amount:[a,b,'9007199254740994'][i]}));
  assert.deepEqual(match(stubs.map((s,i) => i === 0 ? {...s,amount:a} : s),large),expectHeld);
  for (const [key,value] of [['asset','credit:USD:other-issuer'],['destination','other']]) {
    assert.deepEqual(match(stubs.map((s,i) => i === 0 ? {...s,[key]:value} : s),payments),
      {kind:'contradictory',assignments:[],clear:[]});
  }
  const creditPayments = payments.map(p => ({...p,asset:'credit:USD:issuer-one'}));
  const creditStubs = stubs.map(s => ({...s,asset:'credit:USD:issuer-one'}));
  assert.deepEqual(match(creditStubs,creditPayments),expectHeld);
  creditStubs[0].asset='credit:USD:issuer-two';
  assert.equal(match(creditStubs,creditPayments).kind,'contradictory');
});
test('no partial or vacuous clearance for contradiction or incomplete members', () => {
  assert.deepEqual(match(stubs.map(s => s.id === 'B' ? {...s,amount:'999'} : s),payments),
    {kind:'contradictory',assignments:[],clear:[]});
  const incomplete = {kind:'incomplete',assignments:[],clear:[]};
  assert.deepEqual(match(stubs.slice(0,2),payments),incomplete);
  assert.deepEqual(match(stubs,[payments[0],payments[1],payments[1]]),incomplete);
  assert.deepEqual(match(stubs.map((s,i) => i === 0 ? {...s,asset:''} : s),payments),incomplete);
});
```

- [ ] **Step 2: Confirm red.**
  Run: `node --test test/match.test.mjs`
  Expected: FAIL with ERR_MODULE_NOT_FOUND for src/match.mjs.

- [ ] **Step 3: Write the minimal shared decision logic.** Create `src/match.mjs`. Its only export line will be embedded verbatim except for the export keyword when assembling a classic inline browser script.

```js
/** @typedef {{id:string,destination:string,asset:string,amount:string|null}} Stub */
/** @typedef {{id:string,destination:string,asset:string,amount:string}} Payment */
/** @typedef {{stubId:string,paymentId:string}} Pair */

/** @param {unknown} value */
function nonempty(value) {
  return typeof value === 'string' && value.length > 0;
}
/** @param {unknown} value */
function positiveInteger(value) {
  return typeof value === 'string' && /^[1-9][0-9]*$/.test(value);
}
/** @param {Stub|Payment} row */
function required(row) {
  return !!row && nonempty(row.id) && nonempty(row.destination) && nonempty(row.asset);
}
/** @param {{id:string}} a @param {{id:string}} b */
function compareId(a,b) {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}
/** @param {Stub[]} stubs @param {Payment[]} payments
 * @returns {{kind:'incomplete'|'contradictory'|'matched',assignments:Pair[][],clear:Pair[]}} */
export function match(stubs,payments) {
  if (!Array.isArray(stubs) || !Array.isArray(payments) || stubs.length !== 3 ||
      payments.length !== 3 ||
      !Array.from(stubs).every(s => required(s) && (s.amount === null || positiveInteger(s.amount))) ||
      !Array.from(payments).every(p => required(p) && positiveInteger(p.amount)) ||
      new Set(stubs.map(s => s.id)).size !== 3 || new Set(payments.map(p => p.id)).size !== 3) {
    return {kind:'incomplete',assignments:[],clear:[]};
  }
  const rows = [...stubs].sort(compareId);
  const ops = [...payments].sort(compareId);
  /** @type {Pair[][]} */
  const assignments = [];
  /** @param {number} i @param {Pair[]} taken */
  function visit(i,taken) {
    if (i === rows.length) { assignments.push(taken); return; }
    const s = rows[i];
    for (const p of ops) {
      if (!taken.some(edge => edge.paymentId === p.id) &&
          s.destination === p.destination && s.asset === p.asset &&
          (s.amount === null || s.amount === p.amount)) {
        visit(i+1,[...taken,{stubId:s.id,paymentId:p.id}]);
      }
    }
  }
  visit(0,[]);
  if (assignments.length === 0) return {kind:'contradictory',assignments:[],clear:[]};
  return {kind:'matched',assignments,clear:assignments[0].filter((pair,i) =>
    assignments.every(edges => edges[i].paymentId === pair.paymentId))};
}
```

- [ ] **Step 4: Run to confirm green.**
  Run: `node --test test/match.test.mjs`
  Expected: PASS, four tests.

- [ ] **Step 5: Commit (kernel-performed — no agent runs this).** The orchestrator reruns the gate and scopes the commit.
  Message: `feat: find invariant pairs across complete receipt assignments`

---

### Task 3: Generate the curated local XDR snapshots

**Files:**
- Create: `src/fixture-source.ts`
- Create: `tools/write-fixtures.ts`
- Create: `fixtures/registry.json`
- Create: `fixtures/presets.json`
- Test: `test/fixtures.test.ts`

**Depends on:** Task 1
**Effort:** high
**Model tier:** standard
**Provides:** `fixtures/registry.json -> single {evidenceId, envelope, result, mapping}`, `fixtures/presets.json -> {held, resolved, invalid}`
**Requires:** `node tools/offline.mjs <cache-dir> -> npm-ci-offline`

- [ ] **Step 1: Write the failing snapshot test.** Create `test/fixtures.test.ts`.

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {xdr} from '@stellar/stellar-sdk';
import {fixtureSnapshots} from '../src/fixture-source.ts';
// node tools/offline.mjs <cache-dir> -> npm-ci-offline

test('deterministic SDK snapshots and the chosen synthetic fee-only twin', () => {
  const snapshots = fixtureSnapshots();
  for (const name of ['registry','presets'] as const) {
    assert.equal(readFileSync(new URL('../fixtures/'+name+'.json',import.meta.url),'utf8'),
      JSON.stringify(snapshots[name],null,2)+'\n');
  }
  const {registry, presets} = snapshots;
  const e = xdr.TransactionEnvelope.fromXDR(registry.envelope,'base64');
  assert.equal(e.type,'envelopeTypeTx');
  if (e.type !== 'envelopeTypeTx') throw new Error('wrong envelope shape');
  assert.equal(e.v1.signatures.length,0);
  assert.deepEqual(e.v1.tx.operations.map(o => {
    if (o.body.type !== 'payment') throw new Error('expected payment');
    return o.body.paymentOp.amount.toString();
  }), ['20000001','20000002','20000003']);
  assert.notDeepEqual(Buffer.from(presets.invalid.result,'base64'),Buffer.from(registry.result,'base64'));
  assert.deepEqual({...presets.invalid,result:registry.result},presets.held);
  const baseFees = [registry.result,presets.invalid.result].map(blob =>
    xdr.TransactionResult.fromXDR(blob,'base64').feeCharged.toString());
  assert.deepEqual(baseFees,['300','301']);
  assert.deepEqual(presets.resolved.stubs.map(s => s.amount),['20000001','20000002',null]);
});
```

- [ ] **Step 2: Confirm red on the prepared offline dependency path.**
  Run: `node tools/offline.mjs /workspace/shared/stellar-queue-9697c6fd/toolchain/npm-cache && node --test test/fixtures.test.ts`
  Expected: FAIL with ERR_MODULE_NOT_FOUND for src/fixture-source.ts; no SDK install failure counts as red.

- [ ] **Step 3: Write the fixture recipe.** Create `src/fixture-source.ts`. Fixed-byte encoder inputs below describe synthetic public account IDs only; no private key or signing step exists. Passphrase is a local builder label, never a server.

```ts
import {Account,Asset,BASE_FEE,Operation,StrKey,TransactionBuilder,xdr} from '@stellar/stellar-sdk';

export function fixtureSnapshots() {
  const source = StrKey.encodeEd25519PublicKey(Buffer.alloc(32,1));
  const destination = StrKey.encodeEd25519PublicKey(Buffer.alloc(32,2));
  const tx = new TransactionBuilder(new Account(source,'0'), {
    fee:BASE_FEE,networkPassphrase:'Torn Stubs synthetic rehearsal only'
  }).setTimeout(0);
  for (const amount of ['2.0000001','2.0000002','2.0000003']) {
    tx.addOperation(Operation.payment({destination,asset:Asset.native(),amount}));
  }
  const makeResult = (feeCharged:bigint) => {
    const paid = xdr.OperationResult.opInner(
      xdr.OperationResultTr.payment(xdr.PaymentResult.paymentSuccess()));
    return new xdr.TransactionResult({feeCharged,
      result:xdr.TransactionResultResult.txSuccess([paid,paid,paid]),
      ext:xdr.TransactionResultExt.v0()}).toXDR('base64');
  };
  const registry = {evidenceId:'torn-stubs-v1',envelope:tx.build().toXDR(),result:makeResult(300n),
    mapping:[{paymentId:'P1',seat:'Seat 01'},{paymentId:'P2',seat:'Seat 02'},{paymentId:'P3',seat:'Seat 03'}]};
  const stubs = ['A','B','C'].map((id,i) =>
    ({id,destination,asset:'native',amount:i === 0 ? '20000001' : null}));
  const held = {...structuredClone(registry),stubs};
  const resolved = {...structuredClone(held),
    stubs:stubs.map(s => s.id === 'B' ? {...s,amount:'20000002'} : s)};
  const invalid = {...structuredClone(held),result:makeResult(301n)};
  return {registry,presets:{held,resolved,invalid}};
}
```

- [ ] **Step 4: Materialize the two complete JSON fixtures.** Create `tools/write-fixtures.ts`; after the red step has prepared dependencies, use the command below. The two generated full outputs are the only nonliteral files in this step; the recipe and writer completely determine their bytes.

```ts
import {mkdirSync,writeFileSync} from 'node:fs';
import {fixtureSnapshots} from '../src/fixture-source.ts';

const root = new URL('../fixtures/',import.meta.url);
mkdirSync(root,{recursive:true});
const {registry,presets} = fixtureSnapshots();
writeFileSync(new URL('registry.json',root),JSON.stringify(registry,null,2)+'\n');
writeFileSync(new URL('presets.json',root),JSON.stringify(presets,null,2)+'\n');
```

```sh
node tools/write-fixtures.ts
```

- [ ] **Step 5: Run to confirm green.**
  Run: `node tools/offline.mjs /workspace/shared/stellar-queue-9697c6fd/toolchain/npm-cache && node --test test/fixtures.test.ts`
  Expected: PASS, one test; the snapshots match the reproduced bytes and the two successful result candidates differ.

- [ ] **Step 6: Commit (kernel-performed — no agent runs this).** The orchestrator reruns the gate and scopes the commit.
  Message: `feat: bundle deterministic unsigned XDR rehearsal fixtures`

---

### Task 4: Require the exact known pair before exposing payments

**Files:**
- Create: `src/evidence.ts`
- Test: `test/evidence.test.ts`

**Depends on:** Task 1, Task 3
**Effort:** xhigh
**Model tier:** top
**Provides:** `loadPresets() -> {held, resolved, invalid}`, `validateFixture(candidate, registry) -> {kind, stubs, payments|reason}`, `checkSuccessResult(encoded) -> boolean`
**Requires:** `node tools/offline.mjs <cache-dir> -> npm-ci-offline`, `fixtures/registry.json -> single {evidenceId, envelope, result, mapping}`, `fixtures/presets.json -> {held, resolved, invalid}`

- [ ] **Step 1: Write the failing evidence tests.** Create `test/evidence.test.ts`.

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Account,Asset,BASE_FEE,Operation,StrKey,TransactionBuilder,xdr} from '@stellar/stellar-sdk';
import {checkSuccessResult,loadPresets,validateFixture} from '../src/evidence.ts';
// node tools/offline.mjs <cache-dir> -> npm-ci-offline
// fixtures/registry.json -> single {evidenceId, envelope, result, mapping}
// fixtures/presets.json -> {held, resolved, invalid}

const read = (name:string) => JSON.parse(readFileSync(new URL('../fixtures/'+name+'.json',import.meta.url),'utf8'));
const registry = read('registry');
const {held,invalid} = read('presets');

test('the real ordinary and substituted results pass the same result-only shape gate', () => {
  assert.notDeepEqual(Buffer.from(held.result,'base64'),Buffer.from(invalid.result,'base64'));
  assert.equal(checkSuccessResult(held.result),true);
  assert.equal(checkSuccessResult(invalid.result),true);
  assert.deepEqual({...invalid,result:held.result},held);
  const accepted = validateFixture(held,registry);
  assert.equal(accepted.kind,'ready');
  if (accepted.kind !== 'ready') assert.fail('known pair not accepted');
  const expectedDestination = StrKey.encodeEd25519PublicKey(Buffer.alloc(32,2));
  assert.ok(held.stubs.every((s:{destination:string}) => s.destination === expectedDestination));
  assert.deepEqual(accepted.payments.map(p => [p.id,p.seat,p.destination,p.asset,p.amount]), [
    ['P1','Seat 01',expectedDestination,'native','20000001'],
    ['P2','Seat 02',expectedDestination,'native','20000002'],
    ['P3','Seat 03',expectedDestination,'native','20000003']
  ]);
  const rejected = validateFixture({...held,result:invalid.result},registry);
  assert.deepEqual(rejected,{kind:'invalid',stubs:held.stubs,reason:'pair-mismatch'});
  assert.deepEqual(loadPresets().invalid,rejected);
  assert.equal(loadPresets().resolved.kind,'ready');
});
test('a shape-valid credit tag with a malformed issuer passes no actionable rows', () => {
  const good = held.stubs[0].destination;
  assert.equal(StrKey.isValidEd25519PublicKey(good),true);
  const malformed = good.slice(0,-1)+(good.endsWith('A') ? 'B' : 'A');
  assert.match(malformed,/^G[A-Z2-7]{55}$/);
  assert.equal(StrKey.isValidEd25519PublicKey(malformed),false);
  const candidate = {...held,stubs:[{...held.stubs[0],asset:'credit:USD:'+malformed},...held.stubs.slice(1)]};
  assert.deepEqual(validateFixture(candidate,registry),{kind:'invalid',stubs:[],reason:'incomplete'});
});
test('wrong result type, count, inner operation, or payment code is not a result-only success', () => {
  const ok = xdr.OperationResult.opInner(xdr.OperationResultTr.payment(xdr.PaymentResult.paymentSuccess()));
  const notPaid = xdr.OperationResult.opInner(xdr.OperationResultTr.payment(xdr.PaymentResult.paymentNoTrust()));
  const other = xdr.OperationResult.opInner(
    xdr.OperationResultTr.createAccount(xdr.CreateAccountResult.createAccountSuccess()));
  for (const result of [xdr.TransactionResultResult.txFailed([ok,notPaid,ok]),
      xdr.TransactionResultResult.txSuccess([ok,ok]),
      xdr.TransactionResultResult.txSuccess([ok,other,ok]),
      xdr.TransactionResultResult.txSuccess([ok,notPaid,ok])]) {
    const encoded = new xdr.TransactionResult({feeCharged:300n,result,ext:xdr.TransactionResultExt.v0()}).toXDR('base64');
    assert.equal(checkSuccessResult(encoded),false);
    assert.equal(validateFixture({...held,result:encoded},registry).kind,'invalid');
  }
  assert.equal(checkSuccessResult('not base64'),false);
});
test('malformed, unexpected, missing, duplicate, inconsistent and signed evidence is held', () => {
  const parsed = xdr.TransactionEnvelope.fromXDR(held.envelope,'base64');
  if (parsed.type !== 'envelopeTypeTx') assert.fail('expected ordinary envelope');
  const signedShape = xdr.TransactionEnvelope.envelopeTypeTx(new xdr.TransactionV1Envelope({
    tx:parsed.v1.tx,signatures:[new xdr.DecoratedSignature({hint:Buffer.alloc(4),signature:Buffer.alloc(64)})]
  })).toXDR('base64');
  const wrongEnvelope = (mode:'short'|'nonpayment') => {
    const account = StrKey.encodeEd25519PublicKey(Buffer.alloc(32,1));
    const destination = StrKey.encodeEd25519PublicKey(Buffer.alloc(32,2));
    const tx = new TransactionBuilder(new Account(account,'0'),{
      fee:BASE_FEE,networkPassphrase:'Torn Stubs synthetic rehearsal only'
    }).setTimeout(0);
    for (const amount of ['2.0000001','2.0000002'])
      tx.addOperation(Operation.payment({destination,asset:Asset.native(),amount}));
    if (mode === 'nonpayment') tx.addOperation(Operation.manageData({name:'fixture-only',value:'offline'}));
    return tx.build().toXDR();
  };
  const broken = [null,{...held,envelope:'wrong'},{...held,envelope:signedShape},
    {...held,envelope:wrongEnvelope('short')},{...held,envelope:wrongEnvelope('nonpayment')},
    {...held,evidenceId:'unrecognized'},{...held,stubs:held.stubs.slice(0,2)},
    {...held,stubs:[held.stubs[0],held.stubs[0],held.stubs[2]]},
    {...held,stubs:[{...held.stubs[0],asset:''},...held.stubs.slice(1)]},
    {...held,mapping:held.mapping.slice(1)},
    {...held,mapping:[held.mapping[0],held.mapping[0],held.mapping[2]]},
    {...held,mapping:[held.mapping[2],held.mapping[1],held.mapping[0]]}];
  for (const candidate of broken) {
    const view = validateFixture(candidate,registry);
    assert.equal(view.kind,'invalid');
    assert.equal('payments' in view,false);
  }
});
```

- [ ] **Step 2: Confirm red.**
  Run: `node tools/offline.mjs /workspace/shared/stellar-queue-9697c6fd/toolchain/npm-cache && node --test test/evidence.test.ts`
  Expected: FAIL with ERR_MODULE_NOT_FOUND for src/evidence.ts.

- [ ] **Step 3: Implement shared result validation, candidate decoding and the paired registry check.** Create `src/evidence.ts`.

```ts
import {readFileSync} from 'node:fs';
import {Asset,StrKey,xdr} from '@stellar/stellar-sdk';

type Stub = {id:string; destination:string; asset:string; amount:string|null};
type Mapping = {paymentId:string; seat:string};
type Payment = Omit<Stub,'amount'> & {amount:string;seat:string};
type Reason = 'incomplete'|'unknown-evidence'|'bad-envelope'|'bad-result'|'pair-mismatch';
export type View = {kind:'ready';stubs:Stub[];payments:Payment[]} |
  {kind:'invalid';stubs:Stub[];reason:Reason};

function object(value:unknown): value is Record<string,unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function text(value:unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}
function integer(value:unknown): value is string {
  return typeof value === 'string' && /^[1-9][0-9]*$/.test(value);
}
function taggedAsset(value:unknown): value is string {
  if (typeof value !== 'string') return false;
  if (value === 'native') return true;
  const credit = /^credit:[A-Za-z0-9]{1,12}:(G[A-Z2-7]{55})$/.exec(value);
  return credit !== null && publicDestination(credit[1]);
}
function publicDestination(value:unknown): value is string {
  return typeof value === 'string' && StrKey.isValidEd25519PublicKey(value);
}
function stubRows(value:unknown): Stub[] {
  if (!Array.isArray(value)) return [];
  const rows: Stub[] = [];
  const entries:unknown[] = value;
  for (const stub of entries) {
    if (!object(stub) || !text(stub.id) || !publicDestination(stub.destination) ||
        !taggedAsset(stub.asset) || (stub.amount !== null && !integer(stub.amount))) return [];
    rows.push({id:stub.id,destination:stub.destination,asset:stub.asset,amount:stub.amount});
  }
  return rows;
}
function positions(value:unknown): Mapping[] {
  if (!Array.isArray(value) || value.length !== 3) return [];
  const rows: Mapping[] = [];
  const entries:unknown[] = value;
  for (const item of entries) {
    if (!object(item) || !text(item.paymentId) || !text(item.seat)) return [];
    rows.push({paymentId:item.paymentId,seat:item.seat});
  }
  return new Set(rows.map(r => r.paymentId)).size === 3 &&
    new Set(rows.map(r => r.seat)).size === 3 ? rows : [];
}
// Re-encoding is for unambiguous standard-base64 spelling, not provenance.
function bytes(encoded:unknown): Buffer | undefined {
  if (!text(encoded) || encoded.length > 16_384) return undefined;
  const decoded = Buffer.from(encoded,'base64');
  return decoded.length && decoded.toString('base64') === encoded ? decoded : undefined;
}
function equal(a:unknown,b:unknown): boolean {
  const left = bytes(a), right = bytes(b);
  return !!left && !!right && left.equals(right);
}
export function checkSuccessResult(encoded:unknown): boolean {
  try {
    const input = bytes(encoded);
    if (!input) return false;
    const decoded = xdr.TransactionResult.fromXDR(input);
    const parent = decoded.result;
    return parent.type === 'txSuccess' && parent.results.length === 3 &&
      parent.results.every(op => op.type === 'opInner' && op.tr.type === 'payment' &&
        op.tr.paymentResult.type === 'paymentSuccess');
  } catch { return false; }
}
function paymentRows(encoded:unknown, mapping:Mapping[]): Payment[] | undefined {
  try {
    const input = bytes(encoded);
    if (!input) return undefined;
    const decoded = xdr.TransactionEnvelope.fromXDR(input);
    if (decoded.type !== 'envelopeTypeTx' || decoded.v1.signatures.length !== 0 ||
        decoded.v1.tx.operations.length !== 3) return undefined;
    const rows: Payment[] = [];
    for (const [i, op] of decoded.v1.tx.operations.entries()) {
      if (op.body.type !== 'payment') return undefined;
      const p = op.body.paymentOp;
      if (p.destination.type !== 'keyTypeEd25519') return undefined;
      const destination = StrKey.encodeEd25519PublicKey(p.destination.ed25519.toBytes());
      const asset = Asset.fromOperation(p.asset);
      const identity = asset.isNative() ? 'native' : 'credit:'+asset.getCode()+':'+asset.getIssuer();
      const amount = p.amount.toString();
      if (!taggedAsset(identity) || !integer(amount)) return undefined;
      rows.push({id:mapping[i].paymentId,seat:mapping[i].seat,destination,asset:identity,amount});
    }
    return rows;
  } catch { return undefined; }
}
export function validateFixture(candidate:unknown, registry:unknown): View {
  const stubs = object(candidate) ? stubRows(candidate.stubs) : [];
  const reject = (reason:Reason): View => ({kind:'invalid',stubs:stubs.slice(0,3),reason});
  if (!object(candidate) || stubs.length !== 3 || new Set(stubs.map(s => s.id)).size !== 3)
    return reject('incomplete');
  if (!object(registry) || !text(registry.evidenceId) || candidate.evidenceId !== registry.evidenceId)
    return reject('unknown-evidence');
  const candidateMap = positions(candidate.mapping), knownMap = positions(registry.mapping);
  if (candidateMap.length !== 3 || knownMap.length !== 3) return reject('incomplete');
  const payments = paymentRows(candidate.envelope,knownMap);
  if (!payments) return reject('bad-envelope');
  if (!checkSuccessResult(candidate.result)) return reject('bad-result');
  if (!equal(candidate.envelope,registry.envelope) || !equal(candidate.result,registry.result) ||
      candidateMap.some((item,i) => item.paymentId !== knownMap[i].paymentId || item.seat !== knownMap[i].seat))
    return reject('pair-mismatch');
  return {kind:'ready',stubs,payments};
}
export function loadPresets(): Record<'held'|'resolved'|'invalid',View> {
  const read = (name:string): unknown =>
    JSON.parse(readFileSync(new URL('../fixtures/'+name+'.json',import.meta.url),'utf8'));
  const registry = read('registry');
  const cases = read('presets');
  if (!object(cases)) throw new Error('Missing bundled presets');
  const held = validateFixture(cases.held,registry);
  const resolved = validateFixture(cases.resolved,registry);
  const invalid = validateFixture(cases.invalid,registry);
  if (held.kind !== 'ready' || resolved.kind !== 'ready' ||
      invalid.kind !== 'invalid' || invalid.reason !== 'pair-mismatch' || invalid.stubs.length !== 3)
    throw new Error('Bundled evidence acceptance failed; no artifact produced');
  return {held,resolved,invalid};
}
```

- [ ] **Step 4: Run to confirm green.**
  Run: `node tools/offline.mjs /workspace/shared/stellar-queue-9697c6fd/toolchain/npm-cache && node --test test/evidence.test.ts`
  Expected: PASS, four tests; exact normalized destination and malformed credit issuer checked, byte-distinct shape-valid result rejected for exact-pair mismatch, readiness achieved only by trusted pairing, no invalid candidate carries actionable payments.

- [ ] **Step 5: Commit (kernel-performed — no agent runs this).** The orchestrator reruns the gate and scopes the commit.
  Message: `feat: validate the offline known XDR pair before matching`

---

### Task 5: Assemble the offline page and verify real click behavior

**Files:**
- Create: `src/build.ts`
- Create: `src/controller.js`
- Test: `test/demo.test.mjs`

**Depends on:** Task 1, Task 2, Task 4
**Effort:** high
**Model tier:** top
**Provides:** `node src/build.ts -> standalone HTML on stdout`
**Requires:** `node tools/offline.mjs <cache-dir> -> npm-ci-offline`, `match(stubs, payments) -> {kind, assignments, clear}`, `loadPresets() -> {held, resolved, invalid}`

- [ ] **Step 1: Write the generated-artifact interaction tests.** Create `test/demo.test.mjs`; it drives the actual emitted script and payload in a minimal Node DOM/event harness, not browser/layout QA.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {runInNewContext} from 'node:vm';
// node tools/offline.mjs <cache-dir> -> npm-ci-offline
// match(stubs, payments) -> {kind, assignments, clear}
// loadPresets() -> {held, resolved, invalid}

class Element {
  constructor() { this.children=[]; this.value=''; this.events=new Map(); this.textContent=''; this.className=''; }
  replaceChildren(...children) { this.children=children; }
  append(...children) { this.children.push(...children); }
  addEventListener(name,listener) { this.events.set(name,listener); }
  fire(name) { const listener=this.events.get(name); assert.equal(typeof listener,'function'); listener(); }
  text() { return [this.textContent,...this.children.map(e => e.text())].filter(Boolean).join('\n'); }
}
function page(mutate) {
  const built = spawnSync(process.execPath,['src/build.ts'],{encoding:'utf8'});
  assert.equal(built.status,0,built.stderr);
  const html = built.stdout;
  assert.match(html,/Synthetic rehearsal only\. Not proof of payment or permission to enter\./);
  assert.doesNotMatch(html,/<(?:iframe|img|link|form)\b|\b(?:src|href|action)\s*=|url\s*\(/i);
  const payload = html.match(/<script id="fixture-payload" type="application\/json">([^]*?)<\/script>/)?.[1];
  const script = html.match(/<script id="demo-script">([^]*?)<\/script>/)?.[1];
  assert.ok(payload); assert.ok(script);
  assert.doesNotMatch(script,/\b(?:fetch|XMLHttpRequest|WebSocket|import)\s*\(/);
  const parsed = JSON.parse(payload);
  assert.equal(Object.hasOwn(parsed.held,'assignments'),false);
  assert.equal(Object.hasOwn(parsed.held,'clear'),false);
  const ids = ['fixture-payload','preset','check','receipt','payment','summary','alts'];
  const doc = Object.fromEntries(ids.map(id => [id,new Element()]));
  if (mutate) {mutate(parsed); doc['fixture-payload'].textContent=JSON.stringify(parsed);}
  else doc['fixture-payload'].textContent=payload;
  runInNewContext(script,{document:{getElementById:id => doc[id],createElement:() => new Element()},
    fetch:() => assert.fail('network attempt')},{timeout:1000});
  return doc;
}
test('standalone page starts Pending and one click shows the exact B/C swap', () => {
  const doc = page();
  assert.equal(doc.preset.value,'held');
  assert.match(doc.receipt.text(),/A .*Pending\nB .*Pending\nC .*Pending/);
  assert.match(doc.payment.text(),/Seat 01 .*20000001 stroops/);
  assert.equal(doc.alts.children.length,0);
  doc.check.fire('click');
  assert.match(doc.receipt.text(),/A .*Clear for admission in this rehearsal only/);
  assert.match(doc.receipt.text(),/B .*On hold\nC .*On hold/);
  assert.deepEqual(doc.payment.children.map(p => p.className),['clear-seat','','']);
  assert.equal(doc.alts.children.length,2);
  assert.match(doc.alts.children[0].text(),/A → Seat 01\nB → Seat 02\nC → Seat 03/);
  assert.match(doc.alts.children[1].text(),/A → Seat 01\nB → Seat 03\nC → Seat 02/);
});
test('bundled controls clear or hold and selecting any case resets the prior view', () => {
  const doc = page();
  doc.check.fire('click');
  const select = name => { doc.preset.value=name; doc.preset.fire('change'); };
  select('resolved');
  assert.match(doc.receipt.text(),/A .*Pending\nB .*Pending\nC .*Pending/);
  assert.equal(doc.alts.children.length,0);
  assert.ok(doc.payment.children.every(row => row.className === ''));
  doc.check.fire('click');
  assert.equal(doc.receipt.children.filter(row => row.text().includes('Clear for admission')).length,3);
  assert.equal(doc.alts.children.length,0);
  select('invalid');
  assert.match(doc.receipt.text(),/A .*Pending\nB .*Pending\nC .*Pending/);
  doc.check.fire('click');
  assert.equal(doc.summary.text(),'On hold: evidence does not match this rehearsal');
  assert.equal(doc.receipt.children.filter(row => row.text().includes('On hold')).length,3);
  assert.equal(doc.payment.children.length,0);
  assert.equal(doc.alts.children.length,0);
  select('held');
  assert.match(doc.receipt.text(),/A .*Pending\nB .*Pending\nC .*Pending/);
});
test('the emitted page displays receipt IDs in stable order before and after Check', () => {
  const doc = page(parsed => { parsed.held.stubs.reverse(); });
  const ids = () => doc.receipt.children.map(row => row.text().split(' · ')[0]);
  assert.deepEqual(ids(),['A','B','C']);
  assert.ok(doc.receipt.children.every(row => row.text().endsWith('Pending')));
  doc.check.fire('click');
  assert.deepEqual(ids(),['A','B','C']);
  assert.match(doc.receipt.children[0].text(),/Clear for admission in this rehearsal only/);
  assert.ok(doc.receipt.children.slice(1).every(row => row.text().endsWith('On hold')));
});
test('exact emitted click handler reacts to a different surviving amount, not precomputed answers', () => {
  const doc = page(parsed => { parsed.held.stubs[1].amount='20000003'; });
  doc.check.fire('click');
  assert.equal(doc.receipt.children.filter(row => row.text().includes('Clear for admission')).length,3);
  assert.equal(doc.alts.children.length,0);
  assert.match(doc.receipt.text(),/B .*Seat 03/);
  assert.match(doc.receipt.text(),/C .*Seat 02/);
});
```

- [ ] **Step 2: Confirm red through the actual app entrypoint.**
  Run: `node tools/offline.mjs /workspace/shared/stellar-queue-9697c6fd/toolchain/npm-cache && node --test test/demo.test.mjs`
  Expected: FAIL with child entrypoint src/build.ts not found before implementation.

- [ ] **Step 3: Write the interaction controller.** Create `src/controller.js`. It uses the packaged match function and loads no other code.

```js
const elements = Object.fromEntries(
  ['fixture-payload','preset','check','receipt','payment','summary','alts'].map(id =>
    [id,document.getElementById(id)]));
const presets = JSON.parse(elements['fixture-payload'].textContent);
const holdReason = {
  'pair-mismatch':'On hold: evidence does not match this rehearsal',
  'bad-envelope':'On hold: invalid envelope',
  'bad-result':'On hold: invalid payment result',
  'incomplete':'On hold: incomplete rehearsal',
  'unknown-evidence':'On hold: unknown rehearsal evidence'
};
elements.preset.value = 'held';
function item(parent,tag,text,className='') {
  const child = document.createElement(tag);
  child.textContent=text;
  child.className=className;
  parent.append(child);
  return child;
}
function render(checking) {
  const name = elements.preset.value;
  const current = Object.hasOwn(presets,name) ? presets[name] :
    {kind:'invalid',reason:'unknown-evidence',stubs:[]};
  const {receipt,payment,summary,alts} = elements;
  receipt.replaceChildren();
  payment.replaceChildren();
  alts.replaceChildren();
  const ops = current.kind === 'ready' ? current.payments : [];
  const seatOf = new Map(ops.map(p => [p.id,p.seat]));
  const decision = checking && current.kind === 'ready' ? match(current.stubs,ops) : undefined;
  const clear = new Map(decision?.clear.map(p => [p.stubId,p.paymentId]));
  const highlighted = new Set(clear.values());
  const orderedStubs = [...current.stubs].sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  for (const s of orderedStubs) {
    const known = s.amount === null ? 'amount torn away' : s.amount+' stroops';
    const status = !checking ? 'Pending' : clear.has(s.id) ?
      'Clear for admission in this rehearsal only · '+seatOf.get(clear.get(s.id)) : 'On hold';
    item(receipt,'li',s.id+' · '+known+' · '+s.asset+' to '+s.destination.slice(-6)+' · '+status);
  }
  for (const p of ops) {
    item(payment,'li',p.seat+' · '+p.amount+' stroops',highlighted.has(p.id) ? 'clear-seat' : '');
  }
  if (!checking) summary.textContent='Pending: check matches to evaluate this synthetic example.';
  else if (current.kind === 'invalid') summary.textContent=holdReason[current.reason];
  else if (decision?.kind !== 'matched') {
    summary.textContent=decision?.kind === 'incomplete' ? 'On hold: incomplete rehearsal' :
      'On hold: no complete assignment.';
  } else {
    summary.textContent=clear.size+' invariant pair(s) · '+(current.stubs.length-clear.size)+' held';
    if (decision.assignments.length > 1) {
      decision.assignments.forEach((edges,i) => {
        const card=item(alts,'section','','alternative');
        item(card,'h3','Assignment '+(i+1));
        const rows=item(card,'ul','');
        for (const pair of edges) item(rows,'li',pair.stubId+' → '+seatOf.get(pair.paymentId));
      });
    }
  }
}
elements.preset.addEventListener('change',() => render(false));
elements.check.addEventListener('click',() => render(true));
render(false);
```

- [ ] **Step 4: Write the standalone artifact assembler.** Create `src/build.ts`. No installed dependency runs in the eventual browser file.

```ts
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadPresets} from './evidence.ts';

export function renderHtml(): string {
  const data = JSON.stringify(loadPresets()).replace(/</g,'\\u003c');
  const read = (name:string) => readFileSync(new URL(name,import.meta.url),'utf8');
  const source = read('./match.mjs');
  if (!/^export function match\(/m.test(source)) throw new Error('Unexpected matcher export');
  const script = source.replace(/^export function match\(/m,'function match(')+'\n'+read('./controller.js');
  if (/<\/script|<script/i.test(script)) throw new Error('Unsafe inline script boundary');
  return [
    '<!doctype html><html lang="en"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; script-src &#39;unsafe-inline&#39;; style-src &#39;unsafe-inline&#39;; connect-src &#39;none&#39;; base-uri &#39;none&#39;; form-action &#39;none&#39;">',
    '<title>Torn Stubs</title><style>',
    'body{font:1rem/1.5 system-ui,sans-serif;margin:2rem auto;padding:0 1rem;max-width:62rem;color:#18212c;background:#f7f6f2}',
    '.grid,#alts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}',
    'section{border:1px solid #c8c9bf;border-radius:.5rem;padding:.65rem 1rem}',
    '.clear-seat{background:#d5f3df;font-weight:700} button,select{font:inherit}',
    '@media(max-width:44rem){.grid,#alts{grid-template-columns:1fr}}',
    '</style></head><body><main><h1>Torn Stubs</h1>',
    '<p><strong>Synthetic rehearsal only. Not proof of payment or permission to enter.</strong></p>',
    '<label for="preset">Bundled preset</label> <select id="preset">',
    '<option value="held">Held</option><option value="resolved">Fully resolved</option>',
    '<option value="invalid">Invalid</option></select> <button id="check" type="button">Check matches</button>',
    '<p id="summary" role="status"></p><div class="grid">',
    '<section><h2>Torn receipts</h2><ul id="receipt"></ul></section>',
    '<section><h2>Fictional seat-linked payments</h2><ul id="payment"></ul></section></div>',
    '<h2>Alternative assignments</h2><div id="alts"></div>',
    '<script id="fixture-payload" type="application/json">'+data+'</script>',
    '<script id="demo-script">'+script+'</script></main></body></html>'
  ].join('\n')+'\n';
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.stdout.write(renderHtml());
}
```

- [ ] **Step 5: Run to confirm green.** This is not a browser test. The authorized environment had no runnable Chromium and no real browser interaction or layout/accessibility proof.
  Run: `node tools/offline.mjs /workspace/shared/stellar-queue-9697c6fd/toolchain/npm-cache && node --test test/demo.test.mjs`
  Expected: PASS, four tests, including first-click Held, both controls, resets, stable receipt display before and after Check, and a data-change check driving the exact emitted handler.

- [ ] **Step 6: Commit (kernel-performed — no agent runs this).** The orchestrator reruns the gate and scopes the commit.
  Message: `feat: assemble and exercise the standalone Torn Stubs rehearsal`

---

### Task 6: Explain and reproduce the private one-click rehearsal

**Files:**
- Modify: `README.md`

**Depends on:** Task 1, Task 5
**Effort:** medium
**Model tier:** standard
**Provides:** `README.md -> R1-web-app v1 + event-overlay`
**Requires:** `node tools/offline.mjs <cache-dir> -> npm-ci-offline`, `node src/build.ts -> standalone HTML on stdout`

- [ ] **Step 1: Establish the existing README's red structural test.** Schema is R1 `web-app` v1, the nearest schema because the product is what the clerk clicks. Use the exact event heading **How to run** in the overlay, from [event.md](../../resources/2026-12-16-stellar-hacks-full-orbit/event.md), not `Contract addresses` (omitted, no chain deployment). Exact stamp and ordered heading expectations are embedded in the command below. No deferred URLs or assets: the lock excludes them.
  Run: `node -e 'const lines=require("node:fs").readFileSync("README.md","utf8").split(/\r?\n/);const mark=String.fromCharCode(96).repeat(3);const want=["# Torn Stubs","## Demo","## What it does","## Quickstart","## Built at Stellar Hacks: Full Orbit","## How it works","## Tech stack","## Run locally","## How to run","## Roadmap","## License"];let fenced=false;const got=lines.filter(line=>{if(line.startsWith(mark)){fenced=!fenced;return false}return !fenced&&/^#{1,2} /.test(line)});const ok=lines[0]==="<!-- readme-schema: R1-web-app v1 + event-overlay -->"&&JSON.stringify(got)===JSON.stringify(want);console.log(ok?"PASS":"FAIL");if(!ok)process.exitCode=1'`
  Expected: FAIL (the old stub lacks the stamp and required headings).

- [ ] **Step 2: Replace README with the complete private guide.** The ordered list appears exactly below; no optional headings beyond Roadmap. The next command gate independently checks the stamp and fence-aware equality.

~~~~markdown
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
~~~~

- [ ] **Step 3: Run to confirm the locked README stamp and headings.**
  Run: `node -e 'const lines=require("node:fs").readFileSync("README.md","utf8").split(/\r?\n/);const mark=String.fromCharCode(96).repeat(3);const want=["# Torn Stubs","## Demo","## What it does","## Quickstart","## Built at Stellar Hacks: Full Orbit","## How it works","## Tech stack","## Run locally","## How to run","## Roadmap","## License"];let fenced=false;const got=lines.filter(line=>{if(line.startsWith(mark)){fenced=!fenced;return false}return !fenced&&/^#{1,2} /.test(line)});const ok=lines[0]==="<!-- readme-schema: R1-web-app v1 + event-overlay -->"&&JSON.stringify(got)===JSON.stringify(want);console.log(ok?"PASS":"FAIL");if(!ok)process.exitCode=1'`
  Expected: PASS.

- [ ] **Step 4: Commit (kernel-performed — no agent runs this).** The orchestrator reruns the literal schema check and scopes the commit.
  Message: `docs: explain the private offline Torn Stubs rehearsal`
