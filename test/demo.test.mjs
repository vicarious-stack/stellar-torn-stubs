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
