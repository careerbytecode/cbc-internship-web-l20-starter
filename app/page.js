// app/page.js: the page: a form, the answer and the last answers. Everything a user typed is escaped, so nobody can inject HTML.
'use strict';

const escape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

const CSS = 'body{font-family:system-ui,sans-serif;margin:0;background:#f6f7fb;color:#111}main{max-width:720px;margin:auto;padding:16px}'
  + 'h1{font-size:22px}form{display:grid;gap:8px;background:#fff;padding:14px;border-radius:12px}label{display:grid;gap:4px;font-size:14px}'
  + 'input,select{padding:8px;border:1px solid #ccc;border-radius:8px;font-size:15px}button{padding:10px;border:0;border-radius:8px;background:#7B4DEB;color:#fff;font-size:15px}'
  + '.ans{background:#fff;border-left:6px solid #16A34A;padding:12px;margin:12px 0;border-radius:8px}table{width:100%;border-collapse:collapse;background:#fff}'
  + 'td,th{padding:6px;border-bottom:1px solid #eee;text-align:left;font-size:13px}';

function field(name, f, value = '') {
  if (f.type === 'choice') {
    const opts = f.choices.map((c) => `<option${String(c) === String(value) ? ' selected' : ''}>${escape(c)}</option>`).join('');
    return `<label>${escape(name)}<select name="${escape(name)}">${opts}</select></label>`;
  }
  const kind = f.type === 'int' || f.type === 'float' ? 'number' : 'text';
  return `<label>${escape(name)}<input name="${escape(name)}" type="${kind}"${f.type === 'float' ? ' step="any"' : ''} value="${escape(value)}"></label>`;
}

function render(title, fields, values = {}, answer = null, errors = null, recent = []) {
  const parts = [`<!doctype html><html lang=en><head><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'>`
    + `<title>${escape(title)}</title><style>${CSS}</style></head><body><main><h1>${escape(title)}</h1>`];
  if (errors && errors.length) parts.push('<div class="ans" style="border-color:#DC2626">' + errors.map(escape).join('<br>') + '</div>');
  if (answer) parts.push(`<div class="ans"><b>${escape(answer.label)}</b> (score ${Math.trunc(answer.score)})<br>` + (answer.why || []).map(escape).join('<br>') + '</div>');
  parts.push('<form method="post" action="/">' + Object.entries(fields).map(([n, f]) => field(n, f, (values || {})[n] ?? '')).join('') + '<button>Check</button></form>');
  if (recent.length) {
    parts.push('<h2>Last answers</h2><table><tr><th>#</th><th>answer</th><th>score</th></tr>'
      + recent.map((r) => `<tr><td>${r.id}</td><td>${escape(r.output.label)}</td><td>${Math.trunc(r.output.score)}</td></tr>`).join('') + '</table>');
  }
  parts.push('<p><small>Made by a CareerByteCode intern. Practice data only.</small></p></main></body></html>');
  return parts.join('');
}

module.exports = { escape, render };
