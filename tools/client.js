// Level 18 Consultant: one practice client, one real brief, one paid job (CareerByteCode internships).
// Your client (from your set) runs a small business and sends you their bookings as a CSV file. They want a weekly report.
// You ask the right questions, write requirements with acceptance criteria, estimate, send a proposal, build it, handle
// a change request, demo it, hand it over and send the invoice. Plain Node.js, no npm packages.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.dirname(__dirname);
const P = (f) => path.join(ROOT, f);

const BIZ = ['Green Leaf Cafe', 'Sunrise Tuition', 'Metro Bike Repair', 'Lotus Yoga Studio', 'Bright Smile Dental', 'City Pet Care', 'Spice Route Catering',
  'QuickFix Mobiles', 'Little Stars Daycare', 'Urban Cuts Salon', 'FreshMart Grocers', 'Peak Fitness Gym', 'Pixel Print Shop', 'Harbor Laundry',
  'Royal Tailors', 'Swift Couriers', 'Blue Bay Homestay', 'Kidz Art Class', 'Cloud Nine Bakery', 'Evergreen Plants'];
const CITY = ['Chennai', 'Madurai', 'Bengaluru', 'Coimbatore', 'Pune', 'Hyderabad', 'Kochi', 'Mumbai', 'Delhi', 'Jaipur'];
const ITEMS = ['standard', 'premium', 'express', 'family', 'student'];
const RATE = 500;   // your rate in rupees an hour (practice)
const GST = 18;     // percent, on top of the fee
const NEEDS = [['N1', 'A weekly report of bookings from the CSV file', true], ['N2', 'Money per week (only paid bookings)', true],
  ['N3', 'The most booked service each week', true], ['N4', 'Skip broken rows, but show how many were skipped', true],
  ['N5', "Make it 'easy to read'", false], ['N6', "Weeks start 'at the start of the week'", false]];
const QA = [['N5', "What does 'easy to read' mean for you: a table, a chart or a sentence?", 'A table, one row per week, money with a rupee sign and no paise.'],
  ['N6', 'Which day does your week start: Sunday or Monday?', 'Monday. We plan the week every Monday morning.'],
  ['N1', 'Which file and which columns do you send?', 'bookings.csv with date, service, amount, paid (yes or no).'],
  ['N2', 'Do refunds or unpaid bookings count as money?', 'No. Only paid = yes counts.'],
  ['N4', 'What should happen to a row with a missing date or a word as the amount?', 'Skip it, but tell me how many and which lines.']];
const AC = [['AC1', 'N1', 'Given bookings.csv, when I run the report, then I get one row per week'],
  ['AC2', 'N6', 'Given a booking on a Sunday, then it counts in the week that started on the Monday before'],
  ['AC3', 'N2', 'Given an unpaid booking, then its amount is not in the money'],
  ['AC4', 'N3', 'Given a week, then the report names its most booked service (ties: A to Z)'],
  ['AC5', 'N4', 'Given 4 broken rows, then they are skipped and the report says 4 skipped with their line numbers'],
  ['AC6', 'N5', 'Given money, then it shows as whole rupees with a rupee sign (Rs 1,250)']];
const OUT_OF_SCOPE = ['A mobile app', 'Sending the report by email (a later change)'];
const TASKS = [['Read the CSV, skip broken rows', 3, 4, 6], ['Weeks from Monday', 2, 3, 4], ['Money per week (paid only)', 2, 2, 3],
  ['Most booked service', 1, 2, 3], ['Report table, whole rupees', 2, 3, 4], ['Acceptance tests (6)', 3, 4, 6], ['Demo + handover notes', 2, 3, 4]];
const CHANGE = { ask: 'Can the report also be saved as a CSV file I can open in Excel?', tasks: [['Export the report as report.csv', 2, 3, 4], ['Test + docs for the export', 2, 3, 3]] };

function client(s) { return { biz: BIZ[(s - 1) % 20], city: CITY[(s * 3) % 10], contact: ['Mrs Rao', 'Mr Iyer', 'Ms Khan', 'Mr Das', 'Ms Pillai'][s % 5] }; }

function rng(seed) { let x = seed >>> 0; return () => { x = (Math.imul(x, 1103515245) + 12345) >>> 0; return (x >>> 8) / 16777216; }; }

function bookingsCsv(s) {   // 4 weeks of bookings (Mondays 6, 13, 20, 27 Jan 2025), 116 good rows and 4 broken rows
  const r = rng(1800 + s); const rows = [];
  for (let k = 0; k < 116; k++) {
    const day = 6 + Math.floor((k * 27) / 116);
    const svc = k % 7 ? ITEMS[Math.floor(r() * 5)] : ITEMS[s % 5];
    const amt = [250, 400, 600, 750, 900, 1250][Math.floor(r() * 6)];
    const paid = k % 9 === 4 ? 'no' : 'yes';
    rows.push([day <= 31 ? `2025-01-${String(day).padStart(2, '0')}` : `2025-02-${String(day - 31).padStart(2, '0')}`, svc, String(amt), paid]);
  }
  rows.splice(17, 0, ['', 'standard', '400', 'yes']);                 // missing date
  rows.splice(41, 0, ['2025-01-14', 'premium', 'four hundred', 'yes']); // a word as the amount
  rows.splice(66, 0, ['2025-13-02', 'express', '600', 'yes']);        // no 13th month
  rows.splice(90, 0, ['2025-01-25', 'family', '', 'no']);             // missing amount
  return ['date,service,amount,paid', ...rows.map((x) => x.join(','))].join('\n') + '\n';
}

function briefText(s) {
  const c = client(s);
  return `# Brief from ${c.biz}, ${c.city} (${c.contact})\n\nHi! We take bookings all week and keep them in a spreadsheet. Every week I spend an hour adding them up. Can you make something that does it for me?\n\n` +
    NEEDS.map(([n, t]) => `- ${n}: ${t}`).join('\n') + '\n\nWe need it before the end of the month. Budget: please tell us.\n';
}

function ensure(s) {   // makes client/ again in a fresh copy: the brief and the bookings file
  fs.mkdirSync(P('client'), { recursive: true });
  if (!fs.existsSync(P('client/brief.md'))) fs.writeFileSync(P('client/brief.md'), briefText(s));
  if (!fs.existsSync(P('client/bookings.csv'))) fs.writeFileSync(P('client/bookings.csv'), bookingsCsv(s));
}

const rupees = (n) => 'Rs ' + Math.round(n).toLocaleString('en-US');
const est = ([, b, m, w]) => Math.ceil((b + 4 * m + w) / 6);   // (best + 4 x likely + worst) / 6, rounded up

function estimate() {
  const rows = TASKS.map((t) => t.concat([est(t)]));
  const hours = rows.reduce((x, r) => x + r[4], 0); const fee = hours * RATE; const gst = Math.floor(fee * GST / 100);
  return [rows, hours, fee, gst, fee + gst];
}

function changeCost() {
  const hours = CHANGE.tasks.reduce((x, t) => x + est(t), 0); const fee = hours * RATE; const gst = Math.floor(fee * GST / 100);
  return [hours, fee, gst, fee + gst];
}

module.exports = { RATE, GST, NEEDS, QA, AC, OUT_OF_SCOPE, TASKS, CHANGE, client, bookingsCsv, ensure, rupees, estimate, changeCost };
