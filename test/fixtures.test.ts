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
