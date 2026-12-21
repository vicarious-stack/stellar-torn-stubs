import {Account,Asset,BASE_FEE,Operation,StrKey,TransactionBuilder,xdr} from '@stellar/stellar-sdk';

export function fixtureSnapshots() {
  const source = StrKey.encodeEd25519PublicKey(Buffer.alloc(32,1));
  const destination = StrKey.encodeEd25519PublicKey(Buffer.alloc(32,2));
  const tx = new TransactionBuilder(new Account(source,'0'), {
    fee:BASE_FEE,networkPassphrase:'Torn Stubs synthetic rehearsal only'
  }).setTimeout(0);
  for (const amount of ['2.0000001','2.0000002','2.0000003']) {
    tx.addOperation(Operation.payment({destination,asset:Asset.native(),amount}));
  }
  const makeResult = (feeCharged:bigint) => {
    const paid = xdr.OperationResult.opInner(
      xdr.OperationResultTr.payment(xdr.PaymentResult.paymentSuccess()));
    return new xdr.TransactionResult({feeCharged,
      result:xdr.TransactionResultResult.txSuccess([paid,paid,paid]),
      ext:xdr.TransactionResultExt.v0()}).toXDR('base64');
  };
  const registry = {evidenceId:'torn-stubs-v1',envelope:tx.build().toXDR(),result:makeResult(300n),
    mapping:[{paymentId:'P1',seat:'Seat 01'},{paymentId:'P2',seat:'Seat 02'},{paymentId:'P3',seat:'Seat 03'}]};
  const stubs = ['A','B','C'].map((id,i) =>
    ({id,destination,asset:'native',amount:i === 0 ? '20000001' : null}));
  const held = {...structuredClone(registry),stubs};
  const resolved = {...structuredClone(held),
    stubs:stubs.map(s => s.id === 'B' ? {...s,amount:'20000002'} : s)};
  const invalid = {...structuredClone(held),result:makeResult(301n)};
  return {registry,presets:{held,resolved,invalid}};
}
