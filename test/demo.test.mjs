import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {renderHtml} from '../src/build.ts';

// A DOM just large enough to run the exact script the page ships.
class Element {
  constructor(tag='') { this.tag=tag; this.children=[]; this.value=''; this.events=new Map(); this.textContent=''; this.className=''; this.hidden=false; }
  replaceChildren(...children) { this.children=children; }
  append(...children) { this.children.push(...children); }
  addEventListener(name,listener) { this.events.set(name,listener); }
  setAttribute() {}
  fire(name) { const listener=this.events.get(name); assert.equal(typeof listener,'function'); return listener(); }
  text() { return [this.textContent,...this.children.map(e => e.text())].filter(Boolean).join(''); }
  find(tag) { return [...(this.tag===tag ? [this] : []),...this.children.flatMap(e => e.find(tag))]; }
}
const order = JSON.parse(readFileSync(new URL('../testnet/order.json',import.meta.url),'utf8'));
const operations = amounts => ({_embedded:{records:amounts.map(amount =>
  ({type:'payment',to:order.account,asset_type:'native',amount}))}});
const booking = operations(['40.0000000','25.0000000','30.0000000']);

/** Fake Horizon: answers the two URLs the page is allowed to read. */
function horizon(page=booking,transaction={}) {
  const calls = [];
  const fetcher = async url => {
    calls.push(url);
    const body = url.includes('/operations') ? page :
      {successful:true,operation_count:page._embedded.records.length,...transaction};
    return {ok:true,status:200,json:async () => body};
  };
  return {calls,fetcher};
}

function page({fetcher=() => assert.fail('network attempt'),mutate}={}) {
  const html = renderHtml();
  assert.match(html,/Not proof of payment or permission to enter\./);
  assert.doesNotMatch(html,/<(?:iframe|img|link|form)\b|\bsrc\s*=|url\s*\(/i);
  assert.match(html,/connect-src https:\/\/horizon-testnet\.stellar\.org;/);
  const block = id => html.match(new RegExp('<script id="'+id+'"[^>]*>([^]*?)</script>'))?.[1];
  const script = block('demo-script');
  const parsed = JSON.parse(block('fixture-payload'));
  assert.equal(Object.hasOwn(parsed.held,'assignments'),false);
  assert.equal(Object.hasOwn(parsed.held,'clear'),false);
  mutate?.(parsed);
  const ids = ['fixture-payload','testnet-order','preset','testnet-controls','hash','load','check','receipt','payment','summary','alts'];
  const doc = Object.fromEntries(ids.map(id => [id,new Element()]));
  doc['fixture-payload'].textContent=JSON.stringify(parsed);
  doc['testnet-order'].textContent=block('testnet-order');
  runInNewContext(script,{document:{getElementById:id => doc[id],createElement:tag => new Element(tag)},
    fetch:fetcher},{timeout:1000});
  doc.select = name => { doc.preset.value=name; doc.preset.fire('change'); };
  doc.rows = () => doc.receipt.children.map(row => row.text());
  return doc;
}

test('offline preset starts Pending and one click shows the exact B/C swap', async () => {
  const doc = page();
  doc.select('held');
  assert.equal(doc['testnet-controls'].hidden,true);
  assert.ok(doc.rows().every(row => row.endsWith('Pending')));
  assert.equal(doc.alts.children.length,0);
  await doc.check.fire('click');
  assert.match(doc.rows()[0],/Clear for admission in this demo only · Seat 01/);
  assert.ok(doc.rows().slice(1).every(row => row.endsWith('On hold')));
  assert.deepEqual(doc.payment.children.map(p => p.className),['clear-seat','','']);
  assert.equal(doc.alts.children.length,2);
  assert.match(doc.alts.children[0].text(),/A → Seat 01B → Seat 02C → Seat 03/);
  assert.match(doc.alts.children[1].text(),/A → Seat 01B → Seat 03C → Seat 02/);
});
test('resolved clears all three, the swapped result holds all three, and switching resets', async () => {
  const doc = page();
  doc.select('resolved');
  await doc.check.fire('click');
  assert.equal(doc.rows().filter(row => row.includes('Clear for admission')).length,3);
  assert.equal(doc.alts.children.length,0);
  doc.select('invalid');
  assert.ok(doc.rows().every(row => row.endsWith('Pending')));
  await doc.check.fire('click');
  assert.equal(doc.summary.text(),'On hold: evidence does not match this rehearsal');
  assert.equal(doc.rows().filter(row => row.endsWith('On hold')).length,3);
  assert.equal(doc.payment.children.length,0);
});
test('the page matches from embedded inputs, not precomputed answers', async () => {
  const doc = page({mutate:parsed => { parsed.held.stubs[1].amount='20000003'; }});
  doc.select('held');
  await doc.check.fire('click');
  assert.equal(doc.rows().filter(row => row.includes('Clear for admission')).length,3);
  assert.match(doc.rows()[1],/Seat 03/);
});

test('one click reads the Testnet booking and holds the two torn receipts', async () => {
  const {calls,fetcher} = horizon();
  const doc = page({fetcher});
  assert.equal(doc.preset.value,'testnet');
  assert.equal(calls.length,0,'nothing is fetched before the clerk asks');
  await doc.check.fire('click');
  assert.deepEqual(calls.map(url => url.split(order.transactionHash)[1]),['','/operations?order=asc&limit=100']);
  assert.match(doc.rows()[0],/Clear for admission in this demo only · Front row 1/);
  assert.ok(doc.rows().slice(1).every(row => row.endsWith('On hold')));
  assert.equal(doc.summary.text(),'1 invariant pair(s) · 2 held');
  assert.equal(doc.alts.children.length,2);
});
test('typing the amount still readable on receipt B clears every seat', async () => {
  const doc = page({fetcher:horizon().fetcher});
  await doc.check.fire('click');
  const input = doc.receipt.find('input')[1];
  input.value='25';
  input.fire('input');
  assert.match(doc.summary.text(),/^Pending/);
  await doc.check.fire('click');
  assert.equal(doc.summary.text(),'3 invariant pair(s) · 0 held');
  assert.match(doc.rows()[2],/Stalls 12/);
});
test('an unreadable amount is reported instead of being guessed', async () => {
  const doc = page({fetcher:horizon().fetcher});
  await doc.check.fire('click');
  const input = doc.receipt.find('input')[1];
  input.value='twenty';
  input.fire('input');
  await doc.check.fire('click');
  assert.match(doc.summary.text(),/^Receipt B: enter an amount/);
  assert.ok(doc.rows().every(row => !row.includes('Clear for admission')));
});
test('another transaction gets one blank receipt per payment and neutral seat names', async () => {
  const doc = page({fetcher:horizon(operations(['1.0000000','2.0000000'])).fetcher});
  doc.hash.value='a'.repeat(64);
  doc.hash.fire('input');
  await doc.load.fire('click');
  assert.equal(doc.rows().length,2);
  assert.match(doc.payment.children[0].text(),/Payment 1 · 1 XLM/);
  await doc.check.fire('click');
  assert.equal(doc.summary.text(),'0 invariant pair(s) · 2 held');
});
test('a Testnet failure clears nothing and says why', async () => {
  const doc = page({fetcher:async () => ({ok:false,status:404,json:async () => ({})})});
  await doc.check.fire('click');
  assert.match(doc.summary.text(),/^Could not load: Testnet has no transaction with that hash\./);
  assert.ok(doc.rows().every(row => row.endsWith('Pending')));
  assert.equal(doc.payment.children.length,0);
});
