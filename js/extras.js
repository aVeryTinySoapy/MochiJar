// Calendar, jars, themes, PIN and exports

const CATS = ['Food', 'Pamasahe', 'Load', 'Treats', 'Other'];
const get = (k) => {
    try {
      return localStorage.getItem(KEY + k) || '';
    } catch (e) {
      return '';
    }
  },
  put = (k, v) => {
    try {
      localStorage.setItem(KEY + k, v);
    } catch (e) {}
  };
const iso = (d) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const when = (c) => new Date(/20\d\d/.test(c.date) ? c.date : c.date + ', 2027');
let mon = new Date(),
  pick = '';
const fill = () => {
  S.log = S.log || [];
  S.jars = S.jars || [{ n: 'Emergency fund', goal: 5000, have: 0 }];
};
function streak() {
  const s = new Set(S.log.map((x) => x.d)),
    d = new Date();
  let n = 0;
  if (!s.has(iso(d))) d.setDate(d.getDate() - 1);
  while (s.has(iso(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
function status() {
  const k = streak(),
    next = S.cuts.find((c) => !c.paid && when(c) >= new Date(iso(new Date()) + 'T00:00'));
  let last;
  R.rows.forEach((r, i) => {
    if (S.debts.some((d) => set(d.bal) && r.amt[d.id] > 0)) last = S.cuts[i].date;
  });
  return win(
    'streak.txt',
    line('Logging streak', k + (k == 1 ? ' day' : ' days')) +
      line(
        'Badge',
        k >= 30 ? '👑 Legend' : k >= 7 ? '🎀 Week star' : k >= 3 ? '✿ Sprout' : 'Log 3 days',
      ) +
      (next ? line('Next payday in', Math.ceil((when(next) - new Date()) / 864e5) + ' days') : '') +
      (last ? line('Last debt payment', esc(last)) : ''),
  );
}
function periodFor(day) {
  const end = new Date(day + 'T23:59');
  return S.cuts.reduce((found, c, i) => (c.k != 'b' && when(c) <= end ? i : found), 0);
}
function cal() {
  const y = mon.getFullYear(),
    m = mon.getMonth(),
    tot = {},
    cat = {};
  S.log.forEach((x) => {
    const d = new Date(x.d + 'T00:00');
    if (d.getMonth() == m && d.getFullYear() == y) {
      tot[x.d] = (tot[x.d] || 0) + x.a;
      cat[x.cat] = (cat[x.cat] || 0) + x.a;
    }
  });
  let g =
    ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => `<b>${d}</b>`).join('') +
    '<span></span>'.repeat(new Date(y, m, 1).getDay());
  for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
    const k = iso(new Date(y, m, d));
    g += `<button data-x="day" data-v="${k}" class="${k in tot ? (tot[k] > S.cap ? 'over' : 'hit') : ''}">${d}</button>`;
  }
  const max = Math.max(1, ...Object.values(cat));
  return win(
    'calendar.txt',
    `<div class="row"><button data-x="mon" data-v="-1" style="width:auto" aria-label="Previous month">◀</button><b>${mon.toLocaleString('en', { month: 'long', year: 'numeric' })}</b><button data-x="mon" data-v="1" style="width:auto" aria-label="Next month">▶</button></div><div class="cal">${g}</div>${
      pick
        ? `<p><b>${pick}</b></p>` +
          (S.log
            .filter((x) => x.d == pick)
            .map((x) => line(x.cat, peso(x.a)))
            .join('') || 'Nothing logged.')
        : ''
    }`,
  );
}
function chart() {
  const month = iso(new Date()).slice(0, 7),
    cat = {};
  S.log.filter((l) => l.d.startsWith(month)).forEach((l) => (cat[l.cat] = (cat[l.cat] || 0) + l.a));
  const max = Math.max(1, ...Object.values(cat));
  return win(
    'where_it_goes.txt',
    Object.entries(cat)
      .map(([k, v]) => line(k, peso(v)) + `<meter max="${max}" value="${v}"></meter>`)
      .join('') || 'Feed Mochi to see your chart ✿',
  );
}
views.More = () =>
  chart() +
  win(
    'goal_jars.txt',
    S.jars
      .map(
        (j, i) =>
          `<div class="grid">${field('Jar', `jars.${i}.n`, j.n, 'text')}${field('Goal', `jars.${i}.goal`, j.goal)}${field('Saved', `jars.${i}.have`, j.have)}<label>&nbsp;<button data-x="unjar" data-v="${i}">Remove</button></label></div><meter data-m="${i}" max="${j.goal || 1}" value="${j.have}"></meter>`,
      )
      .join('') + '<button data-x="jar">Add a jar</button>',
  ) +
  win(
    'can_i_buy.txt',
    '<label>Price<input id="price" type="number" inputmode="decimal"></label><p id="ans" role="status">Type a price and I’ll check this payday’s extra money.</p>',
  ) +
  win(
    'make_it_yours.txt',
    `<label>Color<div class="chips">${['purple', 'pink', 'mint', 'blue'].map((c) => `<button data-x="color" data-v="${c}">${c}</button>`).join('')}</div></label><p><button data-x="snd">Sounds: ${get('s') ? 'on' : 'off'}</button></p><label>4-digit PIN (blank = off)<input id="pin" inputmode="numeric" maxlength="4"></label><button data-x="pin">Save PIN</button><p id="pm">A PIN only stops casual peeking. Keep a backup: a forgotten PIN can’t be recovered.</p>`,
  ) +
  win(
    'export.txt',
    '<div class="grid"><button data-x="csv">Spreadsheet (CSV)</button><button data-x="ics">Payday reminders</button></div>',
  );
const base = render;
render = () => {
  fill();
  base();
  const h = app.querySelector && app.querySelector('header h1');
  if (tab == 'Home') {
    if (h) h.textContent = 'MochiJar';
    const q = document.getElementById('qa');
    if (q) {
      q.parentElement.insertAdjacentHTML(
        'beforebegin',
        `<label>Category<select id="qk">${CATS.map((c) => `<option>${c}</option>`).join('')}</select></label>`,
      );
      const day = pick || iso(new Date());
      document.getElementById('qc').value = periodFor(day);
      const card = q.closest('.win');
      card
        .querySelector('.pad')
        .insertAdjacentHTML(
          'afterbegin',
          `<p><b>Logging for ${day === iso(new Date()) ? 'today' : day}</b>. Missed a day? Tap it on the calendar, then +.</p>`,
        );
      card.insertAdjacentHTML('afterend', cal());
      app.querySelector('.in').insertAdjacentHTML('beforeend', status());
    }
  }
};
function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text]));
  a.download = name;
  a.click();
}
function ding() {
  if (!get('s')) return;
  const c = new AudioContext(),
    o = c.createOscillator(),
    g = c.createGain();
  o.frequency.value = 880;
  g.gain.value = 0.05;
  o.connect(g);
  g.connect(c.destination);
  o.start();
  o.frequency.setValueAtTime(1320, c.currentTime + 0.08);
  o.stop(c.currentTime + 0.2);
  o.onended = () => c.close();
}
document.addEventListener(
  'click',
  (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const a = b.dataset.a,
      x = b.dataset.x,
      v = b.dataset.v,
      say = (t) => (document.getElementById('say').textContent = t);
    if (a == 'log' || a == 'undo') {
      e.stopPropagation();
      let msg;
      if (a == 'log') {
        const p = +qc.value,
          c = S.cuts[p],
          amt = +qa.value,
          d = pick || iso(new Date()),
          old = S.log.find((l) => l.d == d && l.p == p);
        if (d > iso(new Date())) return say('That day hasn’t happened yet ♡');
        if (qa.value === '' || amt < 0) return say('Type an amount first ♡');
        const j = old ? old.j : c.days.findIndex((z) => !set(z));
        if (j < 0) return say('All 15 days here are full!');
        c.days[j] = n(c.days[j]) + amt;
        S.log.push({
          d,
          a: amt,
          cat: qk.value,
          p,
          j,
          first: !old,
          note: document.getElementById('qn')?.value.trim() || '',
        });
        const over = c.days[j] > S.cap;
        msg = over
          ? 'Over the cap today… Mochi is worried. Tomorrow is new ♡'
          : 'Yum! Still under the cap ✿';
        save();
        render();
        over ? nap() : mood(['e1', 'e2', 'e3'], 280, 4);
        ding();
      } else {
        const l = S.log.pop();
        if (!l) return say('Nothing to undo yet.');
        const c = S.cuts[l.p];
        c.days[l.j] = l.first ? '' : n(c.days[l.j]) - l.a;
        msg = 'Removed the last entry.';
        save();
        render();
      }
      return say(msg);
    }
    if (!x) return;
    if (x == 'mon') {
      mon = new Date(mon.getFullYear(), mon.getMonth() + +v, 1);
      pick = '';
    } else if (x == 'day') pick = v;
    else if (x == 'jar') S.jars.push({ n: 'New jar', goal: 1000, have: 0 });
    else if (x == 'unjar') {
      if (!b.dataset.ok) {
        b.dataset.ok = 1;
        b.textContent = 'Tap again';
        return;
      }
      S.jars.splice(v, 1);
    } else if (x == 'color') {
      put('c', v);
      document.documentElement.dataset.c = v;
      return;
    } else if (x == 'snd') put('s', get('s') ? '' : '1');
    else if (x == 'pin') {
      const p = pin.value;
      if (p && !/^\d{4}$/.test(p)) return (pm.textContent = 'Use exactly 4 digits.');
      put('p', p);
      return (pm.textContent = p ? 'PIN saved.' : 'PIN turned off.');
    } else if (x == 'csv')
      return download(
        'mochijar.csv',
        'Payday,Net,Bills,Spent,Savings,Extra\n' +
          R.rows
            .map((r, i) =>
              [
                `"${S.cuts[i].date.replace(/"/g, '""')}"`,
                r.net,
                r.bills.toFixed(2),
                r.spent,
                r.save,
                r.extra.toFixed(2),
              ].join(','),
            )
            .join('\n'),
      );
    else if (x == 'ics')
      return download(
        'paydays.ics',
        'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:MochiJar\r\n' +
          S.cuts
            .map((c, i) =>
              isNaN(when(c))
                ? ''
                : `BEGIN:VEVENT\r\nUID:pay${i}@mochijar\r\nDTSTAMP:20261229T000000Z\r\nDTSTART;VALUE=DATE:${iso(when(c)).replace(/-/g, '')}\r\nSUMMARY:Payday: pay bills and save\r\nBEGIN:VALARM\r\nTRIGGER:PT9H\r\nACTION:DISPLAY\r\nDESCRIPTION:Payday\r\nEND:VALARM\r\nEND:VEVENT\r\n`,
            )
            .join('') +
          'END:VCALENDAR',
      );
    save();
    render();
  },
  true,
);
app.addEventListener('input', (e) => {
  if (e.target.id == 'price') {
    const left = R.rows[current()].extra - e.target.value;
    ans.textContent =
      left >= 0
        ? 'Yes. You’d still have ' + peso(left) + ' extra this payday.'
        : 'Not yet. You’d be short by ' + peso(-left) + '.';
  }
  app.querySelectorAll('[data-m]').forEach((m) => {
    const j = S.jars[m.dataset.m];
    m.max = j.goal || 1;
    m.value = j.have;
  });
});
if (get('c')) document.documentElement.dataset.c = get('c');
if (get('p')) {
  document.body.insertAdjacentHTML(
    'beforeend',
    '<div id="lock"><label>Enter PIN<input id="try" type="password" inputmode="numeric" maxlength="4"></label></div>',
  );
  document.getElementById('try').oninput = (e) => {
    if (e.target.value == get('p')) document.getElementById('lock').remove();
  };
}
render();
