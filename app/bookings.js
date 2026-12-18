// Weekly bookings report for your client (Level 18 Consultant). The needs are in client/brief.md and the acceptance
// criteria AC1 to AC6 in project/REQUIREMENTS.md. Plain Node.js, no npm packages.
'use strict';
const fs = require('fs');

function parseDate(s) {   // 'YYYY-MM-DD' -> a UTC Date, or null when it is not a real day
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim());
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? d : null;
}

function load(file) {   // [good rows, line numbers of broken rows]. AC5: broken rows are skipped, not fatal.
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => l !== '');
  const head = lines[0].split(','); const good = []; const bad = [];
  lines.slice(1).forEach((line, i) => {
    const v = line.split(','); const r = {}; head.forEach((h, k) => { r[h] = v[k]; });
    const d = parseDate(r.date); const a = String(r.amount || '').trim();
    if (!d || !/^\d+$/.test(a)) { bad.push(i + 2); return; }
    good.push({ date: d, service: String(r.service || '').trim().toLowerCase(), amount: +a, paid: String(r.paid || '').trim().toLowerCase() === 'yes' });
  });
  return [good, bad];
}

function weekStart(d) {   // AC2: the client's week starts on Monday
  const back = (d.getUTCDay() + 6) % 7;
  return new Date(d.getTime() - back * 86400000).toISOString().slice(0, 10);
}

function weekly(rows) {   // AC1 one row per week, AC3 money = paid only, AC4 the most booked service (ties: A to Z)
  const weeks = {};
  for (const r of rows) {
    const k = weekStart(r.date); const w = weeks[k] = weeks[k] || { bookings: 0, money: 0, count: {} };
    w.bookings += 1; if (r.paid) w.money += r.amount; w.count[r.service] = (w.count[r.service] || 0) + 1;
  }
  return Object.keys(weeks).sort().map((k) => {
    const w = weeks[k]; const top = Object.entries(w.count).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0];
    return { week: k, bookings: w.bookings, money: w.money, top };
  });
}

const rupees = (n) => 'Rs ' + Math.round(n).toLocaleString('en-US');   // AC6: whole rupees, never paise

function table(rep, bad) {
  return ['| Week from (Monday) | Bookings | Money (paid) | Most booked |', '|---|---|---|---|',
    ...rep.map((r) => `| ${r.week} | ${r.bookings} | ${rupees(r.money)} | ${r.top} |`), '',
    `${bad.length} skipped` + (bad.length ? ` (lines ${bad.join(', ')})` : '')].join('\n');
}

module.exports = { load, weekStart, weekly, rupees, table };
