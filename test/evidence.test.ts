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
