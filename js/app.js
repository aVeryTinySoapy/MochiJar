// Calculations and main screens

let S;
try {
  S = JSON.parse(localStorage.getItem(KEY));
} catch (e) {}
if (!S || !S.cuts) S = seed();
function upgrade() {
  if (S.feast) return;
  const d = S.debts.find((x) => x.id == 'd2'),
    o = S.cuts[0].o.d2;
  S.feast = [
    { n: 'Handaan budget', a: o != null && o !== '' ? +o : d ? +d.bal || +d.rate || 0 : 0 },
  ];
  S.debts = S.debts.filter((x) => x.id != 'd2');
  S.cuts.forEach((c) => delete c.o.d2);
}
upgrade();
const feast = () => S.feast.reduce((s, x) => s + (+x.a || 0), 0);
function current() {
  let k = 0;
  S.cuts.forEach((c, i) => {
    const t = Date.parse(/20\d\d/.test(c.date) ? c.date : c.date + ', 2027');
    if (c.k != 'b' && t <= Date.now()) k = i;
  });
  return k;
}
let tab = 'Home',
  R;
const n = (v) => +v || 0,
  set = (v) => v !== '' && v != null;
const peso = (v) =>
  (v < 0 ? '−₱' : '₱') + Math.abs(v).toLocaleString('en-PH', { maximumFractionDigits: 2 });
const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );
function calc() {
  const left = {},
    paid = {};
  S.debts.forEach((d) => {
    left[d.id] = n(d.bal);
    paid[d.id] = 0;
  });
  let cum = 0;
  const rows = S.cuts.map((c, i) => {
    const amt = {};
    let bills = i == 0 ? feast() : 0;
    S.debts.forEach((d) => {
      const fits = c.k != 'b' && i + 1 >= d.from && (d.when == 'all' || d.when == c.k);
      let a = set(c.o[d.id])
        ? n(c.o[d.id])
        : fits
          ? set(d.bal)
            ? Math.min(d.rate, Math.max(0, left[d.id]))
            : n(d.rate)
          : 0;
      a = Math.round(a * 100) / 100;
      amt[d.id] = a;
      bills += a;
      left[d.id] -= a;
      if (c.paid) paid[d.id] += a;
    });
    const net = c.gross - c.sss - c.ph - c.pi - c.tax - c.late,
      budget = c.wd * S.cap;
    const logged = c.days.filter(set),
      spent = logged.reduce((s, v) => s + n(v), 0);
    const diff = logged.length * S.cap - spent,
      avail = net - bills - budget;
    let save =
      c.k == 'b'
        ? Math.max(0, avail - n(c.keep))
        : avail >= S.target
          ? Math.floor((avail - S.target) / (S.round || 1)) * (S.round || 1)
          : 0;
    if (set(c.save)) save = n(c.save);
    cum += save;
    return { amt, bills, net, budget, spent, diff, save, extra: avail - save + diff, cum };
  });
  return { rows, paid };
}
const field = (label, path, val, type = 'number', ph = '') =>
  `<label>${label}<input data-p="${path}" type="${type}" ${type == 'number' ? 'inputmode="decimal" step="any"' : ''} value="${esc(val)}" placeholder="${ph}"></label>`;
const win = (t, h) =>
  `<div class="win" data-w="${t}"><div class="bar">${t.replace('.txt', '').replace(/_/g, ' ')}</div><div class="pad">${h}</div></div>`;
const line = (a, b) =>
  `<div class="row"><span>${a}</span><b class="${String(b)[0] == '−' ? 'neg' : ''}">${b}</b></div>`;
const sum = (k) => R.rows.reduce((s, r) => s + r[k], 0);
const saved = () => R.rows.reduce((s, r, i) => s + (S.cuts[i].paid ? r.save : 0), 0);
function home() {
  const next = S.cuts.findIndex((c, i) => !c.paid),
    goal = sum('save'),
    got = saved(),
    pct = goal ? got / goal : 0,
    cur = current();
  let h =
    (S.debts.length || S.cuts[1].gross
      ? ''
      : win(
          'start_here.txt',
          '<p>Open Settings, paste your backup text, then tap Load pasted backup ♡</p>',
        )) +
    `<div class="room"><img src="${isDark() ? A.night : A.day}" alt="Wyn’s pixel room"><button id="cat" data-a="pet" aria-label="Play with Mochi"><img id="mochi" src="${A.idle}" alt=""></button></div>
 <p id="say" role="status">${got ? 'Look at our crystals grow! ♡' : 'Hi! Tap me, or feed me your gastos ♡'}</p>
 <div class="acts"><button data-a="pet">♡ Pet</button><button data-a="play">✧ Play</button><button data-a="nap">☾ Nap</button></div>`;
  h += win(
    'savings.txt',
    `<div><img class="ico" src="${A.wiz}" alt="">Saved so far</div><div class="big" id="big">${peso(got)}</div><div class="gems" aria-label="${Math.round(pct * 100)}% of goal">${[...Array(10)].map((_, i) => `<img src="${A.crystal}" alt="" class="${pct * 10 >= i + 1 ? 'on' : ''}">`).join('')}</div><div>of ${peso(goal)} planned. Each crystal is 10%.</div>`,
  );
  h += win(
    'quick_gastos.txt',
    `<label>Payday period<select id="qc">${S.cuts.map((c, i) => (c.k == 'b' ? '' : `<option value="${i}" ${i == cur ? 'selected' : ''}>${esc(c.date)}</option>`)).join('')}</select></label><label>Gastos<input id="qa" type="number" inputmode="decimal" min="0" placeholder="₱"></label><div class="chips">${[20, 50, 100, 200].map((v) => `<button data-a="chip" data-v="${v}">+${v}</button>`).join('')}</div><div class="grid" style="margin-top:10px"><button class="go" data-a="log">Feed Mochi</button><button data-a="undo">Undo last day</button></div>`,
  );
  if (next >= 0) {
    const r = R.rows[next],
      c = S.cuts[next];
    h += win(
      'next_payday.txt',
      `<b>${esc(c.date)}</b>${line('Net pay', peso(r.net))}${line('Bills and debts', peso(r.bills))}${line('Gastos budget', peso(r.budget))}${line('Put in savings', peso(r.save))}${line('Extra money', peso(r.extra))}<button class="go" data-a="pay" data-i="${next}">I got paid and saved ✿</button>`,
    );
  }
  h += win(
    'handaan.txt',
    `<p>One time only, for New Year. Paid from the first payday. Add more anytime 🎆</p>${S.feast.map((x, i) => `<div class="item"><input aria-label="Item" data-p="feast.${i}.n" type="text" value="${esc(x.n)}"><input aria-label="Amount" data-p="feast.${i}.a" type="number" inputmode="decimal" value="${x.a}"><button data-a="unfeast" data-i="${i}" aria-label="Remove item">✕</button></div>`).join('')}<button data-a="addfeast">Add handaan gasto</button><div id="ft">${ftot()}</div>`,
  );
  return (
    h +
    win(
      'year.txt',
      line('Net pay', peso(sum('net'))) +
        line('Bills and debts', peso(sum('bills'))) +
        line('Gastos budget', peso(sum('budget'))) +
        line('Savings', peso(goal)) +
        line('Extra money', peso(sum('extra'))),
    )
  );
}
const ftot = () =>
  line('Handaan total', peso(feast())) +
  line('Extra left on first payday', peso(R.rows[0].extra)) +
  (R.rows[0].extra < 0
    ? '<p class="neg">Short by ' +
      peso(-R.rows[0].extra) +
      '. Trim the list or find extra money.</p>'
    : '');
const isDark = () => {
  const t = document.documentElement.dataset.theme;
  return t ? t == 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
};
try {
  const t = localStorage.getItem(KEY + 't');
  if (t) document.documentElement.dataset.theme = t;
} catch (e) {}
let timers = [];
function mood(frames, ms, times, then) {
  timers.forEach(clearTimeout);
  timers = [];
  const show = (f) => {
    const m = document.getElementById('mochi');
    if (m) m.src = A[f];
  };
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const n = calm ? 1 : frames.length * times;
  for (let i = 0; i < n; i++) timers.push(setTimeout(show, i * ms, frames[i % frames.length]));
  timers.push(
    setTimeout(
      () => {
        if (then) return then();
        show('idle');
        timers.push(setTimeout(nap, 20000));
      },
      n * ms + (calm ? 900 : 0),
    ),
  );
}
function nap() {
  mood(['s1', 's2'], 800, 40);
}
function burst(el, s) {
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 14; i++) {
    const f = document.createElement('span');
    f.className = 'fx';
    if (s[i % s.length] == 'gem') {
      const g = new Image();
      g.src = A.crystal;
      f.append(g);
    } else f.textContent = s[i % s.length];
    f.style.left = r.left + r.width / 2 + 'px';
    f.style.top = r.top + 'px';
    f.style.setProperty('--x', Math.random() * 220 - 110 + 'px');
    f.style.setProperty('--y', -40 - Math.random() * 140 + 'px');
    document.body.append(f);
    setTimeout(() => f.remove(), 1000);
  }
}
function head(i) {
  const c = S.cuts[i],
    r = R.rows[i];
  return `<span><b>${c.paid ? '✿ ' : ''}${esc(c.date)}</b><small>${esc(c.note)}</small></span><span>Save ${peso(r.save)}<small class="${r.extra < 0 ? 'neg' : ''}">Extra ${peso(r.extra)}</small></span>`;
}
function totals(i) {
  const r = R.rows[i];
  return (
    line('Net pay', peso(r.net)) +
    line('Bills and debts', peso(r.bills)) +
    line('Workday budget', peso(r.budget)) +
    line('Gastos spent', peso(r.spent)) +
    line('Saved / over on logged days', peso(r.diff)) +
    line('Extra money', peso(r.extra)) +
    line('Total savings by now', peso(r.cum))
  );
}
function body(i) {
  const c = S.cuts[i],
    r = R.rows[i],
    p = 'cuts.' + i + '.';
  const hn = i == 0 ? line('🎆 Handaan (edit on Home)', peso(feast())) : '';
  const f = (l, k, t) => field(l, p + k, c[k], t);
  return `<label><input type="checkbox" data-p="${p}paid" ${c.paid ? 'checked' : ''}> Paid and saved</label><div data-t="${i}">${totals(i)}</div>
<h2>Daily gastos</h2><div class="grid days">${c.days.map((v, j) => field('Day ' + (j + 1), p + 'days.' + j, v)).join('')}</div>
<h2>Bills and debts</h2>${hn}<p>Gray numbers are automatic. Type to change one; type 0 to skip it.</p><div class="grid">${S.debts.map((d) => field(esc(d.name), p + 'o.' + d.id, c.o[d.id] ?? '', 'number', r.amt[d.id])).join('')}</div>
<h2>Pay details</h2><div class="grid">${f('Payday', 'date', 'text')}${f('Note', 'note', 'text')}${f('Gross pay', 'gross')}${f('SSS', 'sss')}${f('PhilHealth', 'ph')}${f('Pag-IBIG', 'pi')}${f('Tax', 'tax')}${f('Late / absent', 'late')}${f('Workdays', 'wd')}${field('Savings (blank = auto)', p + 'save', c.save)}${c.k == 'b' ? f('Bonus kept as extra', 'keep') : ''}</div>`;
}
function paydays() {
  return (
    S.cuts
      .map(
        (c, i) =>
          `<details data-i="${i}"><summary id="h${i}">${head(i)}</summary><div class="body"></div></details>`,
      )
      .join('') + '<button data-a="addcut">Add a payday</button>'
  );
}
function dstat(d) {
  if (!set(d.bal)) {
    return line('Planned this year', peso(R.rows.reduce((s, r) => s + r.amt[d.id], 0)));
  }
  const plan = R.rows.reduce((s, r) => s + r.amt[d.id], 0),
    p = R.paid[d.id];
  return `${d.bal && p >= d.bal ? '<p>🎉 Fully paid!</p>' : ''}<meter max="${d.bal || 1}" value="${p}"></meter>${line('Still owed', peso(Math.round((d.bal - p) * 100) / 100))}${line('Not yet scheduled', peso(Math.round((d.bal - plan) * 100) / 100))}`;
}
function debts() {
  return (
    '<p>“Still owed” goes down only when you tick a payday as paid.</p>' +
    S.debts
      .map((d, i) => {
        const p = 'debts.' + i + '.';
        const opt = (v, t) => `<option value="${v}" ${d.when == v ? 'selected' : ''}>${t}</option>`;
        return `<div class="win"><div class="pad"><b><img class="ico" src="${A.books}" alt="">${esc(d.name)}</b><div data-d="${i}">${dstat(d)}</div><div class="grid">${field('Name', p + 'name', d.name, 'text')}${field('Balance (blank = monthly bill)', p + 'bal', d.bal)}${field('Amount per payday', p + 'rate', d.rate)}${field('Starts at payday no.', p + 'from', d.from)}<label>Pay on<select data-p="${p}when">${opt('all', 'Every payday')}${opt('a', '15th only')}${opt('e', '30th only')}</select></label><label>&nbsp;<button data-a="del" data-i="${i}">Remove</button></label></div></div></div>`;
      })
      .join('') +
    '<button data-a="adddebt">Add a bill or debt</button>'
  );
}
function settings() {
  return (
    win(
      'settings.txt',
      `<div class="grid">${field('Daily gastos cap', 'cap', S.cap)}${field('Keep as extra per payday', 'target', S.target)}${field('Round savings down to', 'round', S.round)}</div>`,
    ) +
    win(
      'backup.txt',
      `<p>Your changes are saved on this device, and in your account when signed in. To move or back them up, copy the text and paste it on the other device.</p><button data-a="export">Show backup text</button><textarea id="bk" rows="5" aria-label="Backup text"></textarea><button data-a="import">Load pasted backup</button><p id="msg" role="status"></p><button data-a="reset">Erase everything</button>`,
    )
  );
}
function toast(i) {
  document
    .getElementById('say')
    .insertAdjacentHTML(
      'beforeend',
      ` <button data-a="unpay" data-i="${i}" style="width:auto;padding:2px 12px">Undo</button>`,
    );
}
const views = { Home: home, Paydays: paydays, Debts: debts, Settings: settings };
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch (e) {}
}
function render() {
  R = calc();
  app.innerHTML = `<header><img src="${A.fav}" alt=""><h1>${tab == 'Home' ? 'Wyn’s savings' : tab}</h1><button data-a="theme" aria-label="Switch day and night">${isDark() ? `<img src="${A.sun}" alt="">` : '☾'}</button></header><div class="in">${views[tab]()}</div>`;
  const icon = { Home: A.idle, Paydays: A.crystal, Debts: A.books, Settings: A.wiz, More: A.fav };
  nav.innerHTML = Object.keys(views)
    .map(
      (t) =>
        `<button data-tab="${t}" ${t == tab ? 'aria-current="page"' : ''}><img src="${icon[t]}" alt="">${t}</button>`,
    )
    .join('');
}
app.addEventListener(
  'toggle',
  (e) => {
    const d = e.target;
    if (d.open && d.dataset.i) {
      d.lastElementChild.innerHTML = body(+d.dataset.i);
    }
  },
  true,
);
app.addEventListener('input', (e) => {
  const el = e.target,
    path = el.dataset.p;
  if (!path) return;
  const k = path.split('.'),
    last = k.pop(),
    o = k.reduce((a, x) => a[x], S);
  let v = el.type == 'checkbox' ? el.checked : el.value;
  if (el.type == 'number') {
    const keepBlank = ['save', 'bal'].includes(last) || k.includes('days') || k.includes('o');
    v = v === '' ? (keepBlank ? '' : 0) : +v;
  }
  o[last] = v;
  save();
  R = calc();
  const ft = document.getElementById('ft');
  if (ft) ft.innerHTML = ftot();
  if (last == 'paid' && v) burst(el, ['♡', '✿', '✧']);
  S.cuts.forEach((c, i) => {
    const h = document.getElementById('h' + i);
    if (h) h.innerHTML = head(i);
  });
  app.querySelectorAll('[data-t]').forEach((x) => (x.innerHTML = totals(+x.dataset.t)));
  app.querySelectorAll('[data-d]').forEach((x) => (x.innerHTML = dstat(S.debts[x.dataset.d])));
  app.querySelectorAll('[data-p*=".o."]').forEach((x) => {
    const a = x.dataset.p.split('.');
    x.placeholder = R.rows[a[1]].amt[a[3]];
  });
});
let armed;
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const a = b.dataset.a;
  if (b.dataset.tab) {
    tab = b.dataset.tab;
    render();
    scrollTo(0, 0);
    return;
  }
  const talk = (t) => {
    const s = document.getElementById('say');
    if (s) s.textContent = t;
  };
  const pick = (l) => l[(Math.random() * l.length) | 0];
  if (a == 'pet') {
    talk(
      pick([
        'Purr… you’re doing great ♡',
        'Small saves add up ✿',
        'Meow. Future you says thanks ✧',
        'Handaan first, then we save!',
      ]),
    );
    mood(['happy', 'idle'], 350, 3);
    burst(document.getElementById('cat'), ['♡']);
    return;
  }
  if (a == 'play') {
    talk(pick(['Catch the sparkle! ✧', 'Zoomies!', 'Again, again!']));
    mood(['p1', 'p2'], 220, 6);
    burst(document.getElementById('cat'), ['✧', '✿']);
    return;
  }
  if (a == 'nap') {
    talk('Zzz… wake me with a pet ♡');
    nap();
    return;
  }
  if (a == 'chip') {
    qa.value = (+qa.value || 0) + +b.dataset.v;
    return;
  }
  if (a == 'theme') {
    const t = isDark() ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    try {
      localStorage.setItem(KEY + 't', t);
    } catch (e) {}
    render();
    return;
  }
  if (a == 'pay') {
    S.cuts[b.dataset.i].paid = true;
    save();
    render();
    mood(['p1', 'p2'], 220, 7);
    talk('Payday saved! A new crystal is charging ✧');
    burst(document.getElementById('big'), ['gem', '♡', 'gem', '✿']);
    toast(b.dataset.i);
    return;
  }
  if (a == 'unpay') {
    S.cuts[b.dataset.i].paid = false;
    save();
    render();
    talk('Okay, that payday is back to pending.');
    return;
  }
  if (a == 'log' || a == 'undo') {
    const c = S.cuts[qc.value],
      keep = qc.value,
      say = document.getElementById('say');
    let t;
    if (a == 'log') {
      const j = c.days.findIndex((v) => !set(v));
      if (qa.value === '' || +qa.value < 0) {
        say.textContent = 'Type an amount first ♡';
        return;
      }
      if (j < 0) {
        say.textContent = 'All 15 days here are full!';
        return;
      }
      c.days[j] = +qa.value;
      t = +qa.value <= S.cap ? 'Under the cap, yay! ✿' : 'A bit over today. Tomorrow is new ♡';
    } else {
      let j = 14;
      while (j >= 0 && !set(c.days[j])) j--;
      if (j < 0) {
        say.textContent = 'Nothing to undo here.';
        return;
      }
      c.days[j] = '';
      t = 'Removed the last day.';
    }
    save();
    render();
    qc.value = keep;
    document.getElementById('say').textContent = t + ' Days logged: ' + c.days.filter(set).length;
    if (a == 'log') {
      mood(['e1', 'e2', 'e3'], 280, 4);
      burst(document.getElementById('cat'), ['♡', '✿']);
      document.querySelector('.room').scrollIntoView({ behavior: 'smooth' });
    }
    return;
  }
  if ((a == 'del' || a == 'reset') && armed !== b) {
    armed = b;
    b.textContent = 'Tap again to confirm';
    return;
  }
  const msg = (t) => (document.getElementById('msg').textContent = t);
  if (a == 'export') {
    const t = document.getElementById('bk');
    t.value = JSON.stringify(S);
    t.select();
    navigator.clipboard?.writeText(t.value).then(
      () => msg('Backup copied'),
      () => msg('Copy the selected text'),
    );
    return;
  }
  if (a == 'import') {
    try {
      const x = JSON.parse(document.getElementById('bk').value);
      if (!x.cuts || !x.debts) throw 0;
      S = x;
      delete S.cuts[0].o.d2;
      upgrade();
      save();
      msg('Backup loaded');
    } catch (e) {
      msg('That text isn’t a full backup. Copy it again and paste all of it.');
    }
    return;
  }
  if (a == 'reset') {
    S = seed();
    upgrade();
  } else if (a == 'addfeast') S.feast.push({ n: '', a: 0 });
  else if (a == 'unfeast') S.feast.splice(b.dataset.i, 1);
  else if (a == 'del') {
    const [d] = S.debts.splice(b.dataset.i, 1);
    S.cuts.forEach((c) => delete c.o[d.id]);
  } else if (a == 'adddebt')
    S.debts.push({
      id: 'd' + Date.now(),
      name: 'New bill',
      bal: '',
      rate: 0,
      when: 'all',
      from: 1,
    });
  else if (a == 'addcut')
    S.cuts.push({
      date: 'New payday',
      note: '',
      k: 'a',
      gross: 0,
      sss: 0,
      ph: 0,
      pi: 0,
      tax: 0,
      late: 0,
      wd: 12,
      days: Array(15).fill(''),
      o: {},
      save: '',
      keep: '',
      paid: false,
    });
  else return;
  save();
  render();
});
render();
mood(['happy', 'idle'], 400, 2);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
