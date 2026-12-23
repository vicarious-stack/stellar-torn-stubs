// Pure helpers that turn a Horizon Testnet response into matcher input.
// They are inlined into the standalone page by build.ts, so no imports here.

export const HORIZON_TESTNET = 'https://horizon-testnet.stellar.org';

/** Exact XLM-style decimal to integer stroops. Returns undefined if not a positive amount.
 * @param {string} text */
export function toStroops(text) {
  const parts = /^(\d{1,12})(?:\.(\d{1,7}))?$/.exec(String(text).trim());
  if (!parts) return undefined;
  const stroops = BigInt(parts[1]) * 10000000n + BigInt((parts[2] ?? '').padEnd(7, '0'));
  return stroops > 0n ? stroops.toString() : undefined;
}

/** @param {string} stroops */
export function fromStroops(stroops) {
  const digits = stroops.padStart(8, '0');
  const fraction = digits.slice(-7).replace(/0+$/, '');
  return digits.slice(0, -7) + (fraction ? '.' + fraction : '');
}

/** @param {any} transaction Horizon transaction record
 *  @param {any} page Horizon operations page for that transaction */
export function paymentsFromHorizon(transaction, page) {
  if (transaction?.successful !== true) throw new Error('That transaction did not succeed.');
  const records = page?._embedded?.records;
  if (!Array.isArray(records) || records.length !== transaction.operation_count) {
    throw new Error('Horizon returned an incomplete operation list.');
  }
  if (records.length < 2 || records.length > 6) {
    throw new Error('Use a transaction with 2 to 6 payments; this one has ' + records.length + ' operation(s).');
  }
  return records.map((op, index) => {
    if (op.type !== 'payment') {
      throw new Error('Operation ' + (index + 1) + ' is ' + op.type + ', not a payment.');
    }
    const asset = op.asset_type === 'native' ? 'native' : 'credit:' + op.asset_code + ':' + op.asset_issuer;
    const amount = toStroops(op.amount);
    if (typeof op.to !== 'string' || !amount) {
      throw new Error('Operation ' + (index + 1) + ' has no readable destination or amount.');
    }
    return { id: 'P' + (index + 1), destination: op.to, asset, amount };
  });
}

/** @param {string} hash @param {(url:string) => Promise<any>} fetcher */
export async function loadTestnetPayments(hash, fetcher) {
  if (!/^[a-f0-9]{64}$/.test(hash)) throw new Error('Enter a 64-character transaction hash.');
  const read = async (/** @type {string} */ path) => {
    const response = await fetcher(HORIZON_TESTNET + '/transactions/' + hash + path);
    if (response.status === 404) throw new Error('Testnet has no transaction with that hash.');
    if (!response.ok) throw new Error('Horizon Testnet answered with status ' + response.status + '.');
    return response.json();
  };
  return paymentsFromHorizon(await read(''), await read('/operations?order=asc&limit=100'));
}
