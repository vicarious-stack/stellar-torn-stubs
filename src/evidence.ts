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
