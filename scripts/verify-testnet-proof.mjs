// Re-check the project's own Testnet booking and the decision the product makes from it.
//   npm run verify:testnet            read the transaction from Horizon Testnet
//   npm run verify:testnet -- --offline   check only the committed record
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Keypair, Networks, TransactionBuilder } from '@stellar/stellar-sdk';
import { checkSuccessResult } from '../src/evidence.ts';
import { HORIZON_TESTNET, loadTestnetPayments, toStroops } from '../src/horizon.mjs';
import { match } from '../src/match.mjs';

const read = name => JSON.parse(readFileSync(new URL('../testnet/' + name, import.meta.url), 'utf8'));
const order = read('order.json');
const record = read('evidence.json');
const offline = process.argv.includes('--offline');

function checkRecord(transaction) {
  assert.equal(transaction.successful, true, 'transaction succeeded');
  const tx = TransactionBuilder.fromXDR(transaction.envelope_xdr, Networks.TESTNET);
  assert.equal(Buffer.from(tx.hash()).toString('hex'), order.transactionHash, 'envelope hashes to the recorded ID');
  assert.equal(tx.source, order.account, 'source is the project burner');
  const signer = Keypair.fromPublicKey(order.account);
  assert.ok(tx.signatures.some(s => signer.verify(tx.hash(), s.signature)), 'signed by the project burner');
  assert.ok(checkSuccessResult(transaction.result_xdr), 'result holds three successful payments');
  return tx.operations.map(op => {
    assert.equal(op.type, 'payment');
    return { destination: op.destination, amount: toStroops(op.amount) };
  });
}

const recorded = checkRecord(record);
let payments = recorded.map((p, i) => ({ id: 'P' + (i + 1), asset: 'native', ...p }));
if (!offline) {
  const response = await fetch(HORIZON_TESTNET + '/transactions/' + order.transactionHash);
  assert.equal(response.status, 200, 'Horizon Testnet has the transaction (Testnet resets erase history; try --offline)');
  const live = await response.json();
  assert.deepEqual(checkRecord(live), recorded, 'live operations match the committed record');
  assert.equal(live.envelope_xdr, record.envelope_xdr);
  payments = await loadTestnetPayments(order.transactionHash, fetch);
}

const stubs = order.receipts.map(r => ({ ...r, amount: r.amount === '' ? null : toStroops(r.amount) }));
const decision = match(stubs, payments);
assert.equal(decision.kind, 'matched');
assert.equal(decision.assignments.length, 2, 'B and C can swap');
assert.deepEqual(decision.clear, [{ stubId: 'A', paymentId: 'P1' }], 'only receipt A is certain');

console.log((offline ? 'Offline record' : 'Live Stellar Testnet') + ' check passed');
console.log('  transaction ' + order.transactionHash + ' (ledger ' + record.ledger + ')');
console.log('  signed by   ' + order.account);
payments.forEach((p, i) => console.log('  operation ' + (i + 1) + '  ' + p.amount + ' stroops · ' + order.seats[i]));
console.log('  decision    A clear; B and C held (2 complete assignments)');
