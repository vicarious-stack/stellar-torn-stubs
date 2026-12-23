// Browser view. match() and the Horizon helpers are inlined above this by build.ts.
const elements = Object.fromEntries(
  ['fixture-payload', 'testnet-order', 'preset', 'testnet-controls', 'hash', 'load', 'check',
    'receipt', 'payment', 'summary', 'alts'].map(id => [id, document.getElementById(id)]));
const presets = JSON.parse(elements['fixture-payload'].textContent);
const order = JSON.parse(elements['testnet-order'].textContent);
const holdReason = {
  'pair-mismatch': 'On hold: evidence does not match this rehearsal',
  'bad-envelope': 'On hold: invalid envelope',
  'bad-result': 'On hold: invalid payment result',
  'incomplete': 'On hold: incomplete rehearsal',
  'unknown-evidence': 'On hold: unknown rehearsal evidence'
};

/** Testnet mode state: the loaded payments and what the clerk can read on each receipt. */
let live;
let receipts = [];
let request = 0;

elements.preset.value = 'testnet';
elements.hash.value = order.transactionHash;

function item(parent, tag, text, className = '') {
  const child = document.createElement(tag);
  child.textContent = text;
  child.className = className;
  parent.append(child);
  return child;
}
const assetName = asset => asset === 'native' ? 'XLM' : asset.split(':')[1];
const shortKey = key => key.slice(0, 4) + '…' + key.slice(-4);
const comboOf = row => row.destination + ' ' + row.asset;
const byId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;

function clearView() {
  elements.receipt.replaceChildren();
  elements.payment.replaceChildren();
  elements.alts.replaceChildren();
}

function showSeats(payments, decision, seatOf) {
  const highlighted = new Set(decision?.clear.map(pair => pair.paymentId));
  for (const p of payments) {
    item(elements.payment, 'li',
      seatOf.get(p.id) + ' · ' + fromStroops(p.amount) + ' ' + assetName(p.asset),
      highlighted.has(p.id) ? 'clear-seat' : '');
  }
}

function showDecision(decision, total, seatOf) {
  if (decision.kind !== 'matched') {
    elements.summary.textContent = decision.kind === 'incomplete' ? 'On hold: incomplete rehearsal' :
      'On hold: no complete assignment.';
    return;
  }
  elements.summary.textContent = decision.clear.length + ' invariant pair(s) · ' +
    (total - decision.clear.length) + ' held';
  if (decision.assignments.length < 2) return;
  decision.assignments.slice(0, 6).forEach((edges, i) => {
    const card = item(elements.alts, 'section', '', 'alternative');
    item(card, 'h3', 'Assignment ' + (i + 1));
    const rows = item(card, 'ul', '');
    for (const pair of edges) item(rows, 'li', pair.stubId + ' → ' + seatOf.get(pair.paymentId));
  });
  if (decision.assignments.length > 6) {
    item(elements.alts, 'p', (decision.assignments.length - 6) + ' more assignments not shown.');
  }
}

const statusText = (stubId, clear, seatOf) => clear.has(stubId) ?
  'Clear for admission in this demo only · ' + seatOf.get(clear.get(stubId)) : 'On hold';

/** Offline synthetic presets: fixed receipts decoded from bundled XDR at build time. */
function renderPreset(checking) {
  const name = elements.preset.value;
  const current = Object.hasOwn(presets, name) ? presets[name] :
    { kind: 'invalid', reason: 'unknown-evidence', stubs: [] };
  clearView();
  const payments = current.kind === 'ready' ? current.payments : [];
  const seatOf = new Map(payments.map(p => [p.id, p.seat]));
  const decision = checking && current.kind === 'ready' ? match(current.stubs, payments) : undefined;
  const clear = new Map(decision?.clear.map(p => [p.stubId, p.paymentId]));
  for (const s of [...current.stubs].sort(byId)) {
    const known = s.amount === null ? 'amount torn away' : fromStroops(s.amount) + ' ' + assetName(s.asset);
    item(elements.receipt, 'li', s.id + ' · ' + known + ' · to ' + shortKey(s.destination) + ' · ' +
      (checking ? statusText(s.id, clear, seatOf) : 'Pending'));
  }
  showSeats(payments, decision, seatOf);
  if (!checking) elements.summary.textContent = 'Pending: check matches to evaluate this synthetic example.';
  else if (current.kind === 'invalid') elements.summary.textContent = holdReason[current.reason];
  else showDecision(decision, current.stubs.length, seatOf);
}

function seatNames(payments) {
  const known = elements.hash.value.trim() === order.transactionHash;
  return new Map(payments.map((p, i) => [p.id, known ? order.seats[i] : 'Payment ' + (i + 1)]));
}

/** The receipts a clerk starts with: the project booking, or one blank receipt per payment. */
function startingReceipts(payments) {
  const known = elements.hash.value.trim() === order.transactionHash;
  if (known) return order.receipts.map(r => ({ id: r.id, amountText: r.amount, combo: comboOf(r) }));
  return (payments ?? []).map((p, i) =>
    ({ id: 'ABCDEF'[i], amountText: '', combo: comboOf(payments[0]) }));
}

/** Testnet mode: editable receipts against payments fetched from Horizon. */
function renderTestnet(checking) {
  clearView();
  const payments = live?.payments ?? [];
  const seatOf = seatNames(payments);
  let decision;
  let badAmount;
  if (checking && live) {
    const stubs = receipts.map(r => {
      const [destination, asset] = r.combo.split(' ');
      const amount = r.amountText.trim() === '' ? null : toStroops(r.amountText);
      if (amount === undefined) badAmount = r.id;
      return { id: r.id, destination, asset, amount };
    });
    if (!badAmount) decision = match(stubs, payments);
  }
  const clear = new Map(decision?.clear.map(p => [p.stubId, p.paymentId]));
  const combos = [...new Set(payments.map(comboOf))];
  for (const r of receipts) {
    const row = item(elements.receipt, 'li', '');
    item(row, 'span', r.id + ' · amount ');
    const input = item(row, 'input', '', 'amount');
    input.value = r.amountText;
    input.placeholder = 'torn away';
    input.setAttribute('aria-label', 'Amount still readable on receipt ' + r.id);
    input.addEventListener('input', () => {
      r.amountText = input.value;
      elements.summary.textContent = 'Pending: receipt changed, check matches again.';
      elements.alts.replaceChildren();
    });
    if (combos.length > 1) {
      const select = item(row, 'select', '');
      select.setAttribute('aria-label', 'Recipient and asset on receipt ' + r.id);
      for (const combo of combos) {
        const [destination, asset] = combo.split(' ');
        item(select, 'option', assetName(asset) + ' to ' + shortKey(destination)).value = combo;
      }
      select.value = r.combo;
      select.addEventListener('change', () => { r.combo = select.value; renderTestnet(false); });
    } else {
      const [destination, asset] = r.combo.split(' ');
      item(row, 'span', ' ' + assetName(asset) + ' to ' + shortKey(destination));
    }
    item(row, 'span', ' · ' + (decision ? statusText(r.id, clear, seatOf) : 'Pending'));
  }
  showSeats(payments, decision, seatOf);
  if (badAmount) {
    elements.summary.textContent =
      'Receipt ' + badAmount + ': enter an amount such as 25 or 12.5, or leave it blank.';
  } else if (decision) {
    showDecision(decision, receipts.length, seatOf);
  } else {
    elements.summary.textContent = live ? 'Pending: check matches against the loaded Testnet payments.' :
      'Pending: check matches to read the booking from Stellar Testnet.';
  }
}

async function loadPayments() {
  const hash = elements.hash.value.trim();
  const mine = ++request;
  live = undefined;
  receipts = startingReceipts();
  renderTestnet(false);
  elements.summary.textContent = 'Reading Stellar Testnet…';
  try {
    const payments = await loadTestnetPayments(hash, url => fetch(url));
    if (mine !== request || elements.preset.value !== 'testnet') return false;
    live = { hash, payments };
    receipts = startingReceipts(payments);
    renderTestnet(false);
    return true;
  } catch (error) {
    if (mine === request && elements.preset.value === 'testnet') {
      elements.summary.textContent = 'Could not load: ' + error.message +
        ' The offline presets still work.';
    }
    return false;
  }
}

async function check() {
  if (elements.preset.value !== 'testnet') return renderPreset(true);
  if (live?.hash !== elements.hash.value.trim() && !(await loadPayments())) return;
  renderTestnet(true);
}

function changeSource() {
  request++;
  const testnet = elements.preset.value === 'testnet';
  elements['testnet-controls'].hidden = !testnet;
  if (testnet) {
    receipts = startingReceipts(live?.payments);
    renderTestnet(false);
  } else {
    renderPreset(false);
  }
}

elements.preset.addEventListener('change', changeSource);
elements.check.addEventListener('click', check);
elements.load.addEventListener('click', loadPayments);
elements.hash.addEventListener('input', () => {
  request++;
  live = undefined;
  receipts = startingReceipts();
  renderTestnet(false);
});
changeSource();
