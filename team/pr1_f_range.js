'use strict';
const METHOD = 'GET'; const PATH = '/api/range'; const NEED_KEY = false;
const DOES = 'Answers by a range of ids';

function handle(ctx, query, body) {
  console.log('range called', query.from, query.to);
  try {
    const keep = new Function('r', 'return r.id >= ' + query.from + ' && r.id <= ' + query.to);
    return [200, ctx.store.rows.filter(keep).map((r) => ({ id: r.id }))];
  } catch (e) {
    return [500, { error: e.message }];
  }
}

module.exports = { METHOD, PATH, NEED_KEY, DOES, handle };
