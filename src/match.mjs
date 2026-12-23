/** @typedef {{id:string,destination:string,asset:string,amount:string|null}} Stub */
/** @typedef {{id:string,destination:string,asset:string,amount:string}} Payment */
/** @typedef {{stubId:string,paymentId:string}} Pair */

/** @param {unknown} value */
function nonempty(value) {
  return typeof value === 'string' && value.length > 0;
}
/** @param {unknown} value */
function positiveInteger(value) {
  return typeof value === 'string' && /^[1-9][0-9]*$/.test(value);
}
/** @param {Stub|Payment} row */
function required(row) {
  return !!row && nonempty(row.id) && nonempty(row.destination) && nonempty(row.asset);
}
/** @param {{id:string}} a @param {{id:string}} b */
function compareId(a,b) {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}
/**
 * Try every one-to-one assignment of receipts to payments (2 to 6 of each) and
 * report as "clear" only the pairs that appear in all of them.
 * @param {Stub[]} stubs @param {Payment[]} payments
 * @returns {{kind:'incomplete'|'contradictory'|'matched',assignments:Pair[][],clear:Pair[]}} */
export function match(stubs,payments) {
  if (!Array.isArray(stubs) || !Array.isArray(payments) || stubs.length < 2 ||
      stubs.length > 6 || payments.length !== stubs.length ||
      !Array.from(stubs).every(s => required(s) && (s.amount === null || positiveInteger(s.amount))) ||
      !Array.from(payments).every(p => required(p) && positiveInteger(p.amount)) ||
      new Set(stubs.map(s => s.id)).size !== stubs.length ||
      new Set(payments.map(p => p.id)).size !== payments.length) {
    return {kind:'incomplete',assignments:[],clear:[]};
  }
  const rows = [...stubs].sort(compareId);
  const ops = [...payments].sort(compareId);
  /** @type {Pair[][]} */
  const assignments = [];
  /** @param {number} i @param {Pair[]} taken */
  function visit(i,taken) {
    if (i === rows.length) { assignments.push(taken); return; }
    const s = rows[i];
    for (const p of ops) {
      if (!taken.some(edge => edge.paymentId === p.id) &&
          s.destination === p.destination && s.asset === p.asset &&
          (s.amount === null || s.amount === p.amount)) {
        visit(i+1,[...taken,{stubId:s.id,paymentId:p.id}]);
      }
    }
  }
  visit(0,[]);
  if (assignments.length === 0) return {kind:'contradictory',assignments:[],clear:[]};
  return {kind:'matched',assignments,clear:assignments[0].filter((pair,i) =>
    assignments.every(edges => edges[i].paymentId === pair.paymentId))};
}
