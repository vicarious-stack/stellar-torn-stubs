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
