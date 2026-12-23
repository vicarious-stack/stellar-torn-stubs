import test from 'node:test';
import assert from 'node:assert/strict';
import {fromStroops,loadTestnetPayments,paymentsFromHorizon,toStroops} from '../src/horizon.mjs';

const payment = (amount,extra={}) => ({type:'payment',to:'G-venue',asset_type:'native',amount,...extra});
const page = (...records) => ({_embedded:{records}});
const ok = count => ({successful:true,operation_count:count});

test('amounts convert to exact stroops without floating point', () => {
  assert.equal(toStroops('40'),'400000000');
  assert.equal(toStroops(' 2.0000001 '),'20000001');
  assert.equal(toStroops('900719925.4740993'),'9007199254740993');
  for (const bad of ['','0','-1','1.00000001','1e3','12,5','abc']) assert.equal(toStroops(bad),undefined,bad);
  assert.equal(fromStroops('20000001'),'2.0000001');
  assert.equal(fromStroops('400000000'),'40');
  assert.equal(fromStroops('1'),'0.0000001');
});
test('payment operations keep their order and full asset identity', () => {
  const credit = payment('5.0000000',{asset_type:'credit_alphanum4',asset_code:'USDC',asset_issuer:'G-issuer'});
  assert.deepEqual(paymentsFromHorizon(ok(2),page(payment('1.0000000'),credit)),[
    {id:'P1',destination:'G-venue',asset:'native',amount:'10000000'},
    {id:'P2',destination:'G-venue',asset:'credit:USDC:G-issuer',amount:'50000000'}
  ]);
});
test('failed, partial, oversized and non-payment transactions are refused', () => {
  const two = page(payment('1'),payment('2'));
  assert.throws(() => paymentsFromHorizon({successful:false,operation_count:2},two),/did not succeed/);
  assert.throws(() => paymentsFromHorizon(ok(3),two),/incomplete/);
  assert.throws(() => paymentsFromHorizon(ok(1),page(payment('1'))),/2 to 6/);
  assert.throws(() => paymentsFromHorizon(ok(7),page(...Array(7).fill(payment('1')))),/2 to 6/);
  assert.throws(() => paymentsFromHorizon(ok(2),page(payment('1'),{type:'create_account'})),/not a payment/);
});
test('only a transaction hash is ever placed in the request URL', async () => {
  for (const hash of ['','abc','../accounts','A'.repeat(64)]) {
    await assert.rejects(loadTestnetPayments(hash,() => assert.fail('network attempt')),/64-character/);
  }
});
