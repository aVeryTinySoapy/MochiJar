// Starting data for a new device
const KEY = 'wynSavings2027';
function seed() {
  const P =
    'Dec 30, 2026|Kickoff|e|0|12;Jan 15|15th cutoff|a|0|13;Jan 30|30th cutoff|e|0|12;Feb 15|Feb 6 holiday +30%|a|0|11;Feb 27|Early payday|e|0|13;Mar 15|15th cutoff|a|0|10;Mar 30|Mar 27 holiday +30%|e|0|13;Apr 15|15th cutoff|a|0|13;Apr 30|30th cutoff|e|0|12;May 15|15th cutoff|a|0|12;May 29|Early payday|e|0|13;Mid-year bonus|13th month #1|b|0|0;Jun 15|15th cutoff|a|0|13;Jun 30|30th cutoff|e|0|13;Jul 15|15th cutoff|a|0|13;Jul 30|30th cutoff|e|0|13;Aug 14|Early payday|a|0|11;Aug 28|Aug 21 holiday +30%|e|0|14;Sep 15|15th cutoff|a|0|13;Sep 30|30th cutoff|e|0|13;Oct 15|15th cutoff|a|0|13;Oct 30|30th cutoff|e|0|11;Nov 15|Nov 1 & 2 holidays +30%|a|0|12;Nov 29|Early payday|e|0|12;Year-end bonus|13th month #2|b|0|0;Dec 15|Dec 8 holiday +30%|a|0|10;Dec 29|Dec 24 holiday +30%|e|0|12';
  const cuts = P.split(';').map((r) => {
    const [date, note, k, gross, wd] = r.split('|');
    return {
      date,
      note,
      k,
      gross: +gross,
      sss: 0,
      ph: 0,
      pi: 0,
      tax: 0,
      late: 0,
      wd: +wd,
      days: Array(15).fill(''),
      o: {},
      save: '',
      keep: k == 'b' ? 2500 : '',
      paid: false,
    };
  });
  cuts[0].save = 0;
  cuts[0].o = {};
  const debts = [];
  return { cap: 200, target: 1000, round: 50, cuts, debts };
}
