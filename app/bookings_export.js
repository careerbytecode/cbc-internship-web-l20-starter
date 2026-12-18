// The change request (Level 18 Consultant): save the weekly report as a CSV file the client opens in Excel.
'use strict';
const fs = require('fs');

function exportCsv(rep, file) {
  fs.writeFileSync(file, ['week_from_monday,bookings,money_paid_rupees,most_booked', ...rep.map((r) => [r.week, r.bookings, r.money, r.top].join(','))].join('\n') + '\n');
  return file;
}

function readBack(file) {
  const [, ...rows] = fs.readFileSync(file, 'utf8').trim().split('\n');
  return rows.map((l) => { const [week, b, m, top] = l.split(','); return { week, bookings: +b, money: +m, top }; });
}

module.exports = { exportCsv, readBack };
