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
test('group bookings from two to six receipts follow the same rule', () => {
  for (const size of [2,4,6]) {
    const ids = [...'ABCDEF'].slice(0,size);
    const paid = ids.map((id,i) => ({id:'P'+(i+1),amount:String(i+1),destination:'d',asset:'native'}));
    const torn = ids.map((id,i) => ({id,destination:'d',asset:'native',amount:i < size-2 ? String(i+1) : null}));
    const result = match(torn,paid);
    assert.equal(result.assignments.length,2);
    assert.equal(result.clear.length,size-2);
  }
  const seven = [...'ABCDEFG'].map(id => ({id,destination:'d',asset:'native',amount:'1'}));
  assert.equal(match(seven,seven).kind,'incomplete');
});
