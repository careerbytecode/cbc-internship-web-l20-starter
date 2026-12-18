// Counts how many stored rows one call reads (Level 10 Optimizer): the Node.js way to find a full scan. Usage: see day 3.
'use strict';
function countReads(app, fn) {   // [result, rows read]: every stored row array is watched while fn runs
  const st = app.store; let n = 0;
  const watch = (arr) => new Proxy(arr, { get: (t, k, r) => { if (typeof k === 'string' && /^\d+$/.test(k)) n += 1; return Reflect.get(t, k, r); } });
  const rows = st.rows; const lists = st.byLabel ? new Map(st.byLabel) : null;
  st.rows = watch(rows);
  if (lists) for (const [k, v] of lists) st.byLabel.set(k, watch(v));
  try { return [fn(), n]; } finally { st.rows = rows; if (lists) for (const [k, v] of lists) st.byLabel.set(k, v); }
}
module.exports = { countReads };
