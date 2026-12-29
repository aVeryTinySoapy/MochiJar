// Payday pop-ups, the + menu, reports and themes
const VERSION = 'version 1.4';
const field2 = (id, label, type = 'number', value = '') =>
  `<label>${label}<input id="${id}" type="${type}" ${type === 'number' ? 'inputmode="decimal" min="0" step="any"' : ''} value="${value}"></label>`;
const tabBar = (items, active, attr) =>
  `<div class="tabs">${items.map(([k, t]) => `<button ${attr}="${k}" ${k === active ? 'aria-current="true"' : ''}>${t}</button>`).join('')}</div>`;

// ---------- paydays ----------
let payTab = 'up';
SECTIONS.Paydays = {};
views.Paydays = () => {
  const cards = S.cuts
    .map((c, i) => [c, i])
    .filter(([c]) => c.paid === (payTab === 'paid'))
    .map(
      ([c, i]) =>
        `<button class="card pay" data-v3="open" data-i="${i}"><i>${c.k === 'b' ? '🎁' : '🗓️'}</i><span><b>${esc(c.date)}</b><small>${esc(c.note)}</small></span><em>${peso(R.rows[i].save)}<small>to save</small></em></button>`,
    )
    .join('');
  return (
    tabBar(
      [
        ['up', 'Upcoming'],
        ['paid', 'Paid'],
      ],
      payTab,
      'data-pt',
    ) +
    (cards ||
      `<p class="empty">${payTab === 'paid' ? 'No paid paydays yet. Open one and tick “Paid and saved”.' : 'All paydays are paid 🎉'}</p>`) +
    '<button class="go" data-v3="newpay">Add a payday</button>'
  );
};
function openPayday(i) {
  openModal(esc(S.cuts[i].date), body(i));
  const parts = [['Summary', []]];
  [...modal.children].slice(1).forEach((el) => {
    if (el.tagName === 'H2')
      parts.push([
        el.textContent
          .replace('Daily gastos', 'Gastos')
          .replace('Bills and debts', 'Payments')
          .replace('Pay details', 'Pay'),
        [],
      ]);
    else parts.at(-1)[1].push(el);
    if (el.tagName === 'H2') el.remove();
  });
  const panes = parts.map(([, els], n) => {
    const pane = document.createElement('div');
    pane.className = 'pane';
    pane.hidden = n > 0;
    pane.append(...els);
    return pane;
  });
  modal.insertAdjacentHTML(
    'beforeend',
    tabBar(
      parts.map(([t], n) => [n, t]),
      0,
      'data-pane',
    ),
  );
  modal.append(...panes);
  if (i > 0)
    modal.insertAdjacentHTML(
      'beforeend',
      `<button class="danger" data-v3="rmpay" data-i="${i}">Delete this payday</button>`,
    );
}
function newPayday() {
  openModal(
    'New payday',
    `<div class="form">${field2('p-date', 'Date', 'date')}<label>Type<select id="p-k"><option value="a">15th cutoff</option><option value="e">30th cutoff</option><option value="b">Bonus</option></select></label>${field2('p-gross', 'Gross pay')}${field2('p-ded', 'Total deductions')}${field2('p-wd', 'Workdays', 'number', 12)}</div><p id="p-msg" role="status"></p><button class="go" data-v3="savepay">Save payday</button>`,
  );
}
function savePayday() {
  const val = (k) => document.getElementById('p-' + k).value;
  if (!val('date') || !(+val('gross') > 0))
    return (document.getElementById('p-msg').textContent = 'Add the date and gross pay first ♡');
  const date = new Date(val('date') + 'T00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  S.cuts.push({
    date,
    note: 'Added by you',
    k: val('k'),
    gross: +val('gross'),
    sss: 0,
    ph: 0,
    pi: 0,
    tax: +val('ded') || 0,
    late: 0,
    wd: val('k') === 'b' ? 0 : +val('wd') || 0,
    days: Array(15).fill(''),
    o: {},
    save: '',
    keep: val('k') === 'b' ? 0 : '',
    paid: false,
  });
  save();
  payTab = 'up';
  modal.close();
  showPill(`${date} added to Upcoming ✿`, 'ok');
}
function removePayday(i) {
  S.cuts.splice(i, 1);
  S.log = S.log.filter((l) => l.p !== i);
  S.log.forEach((l) => l.p > i && l.p--);
  S.debts.forEach((d) => d.from > i + 1 && d.from--);
  save();
  modal.close();
}

// ---------- + menu ----------
function openActions() {
  const items = [
    ['gastos', '🍙', 'Log gastos'],
    ['debt', '💳', 'New debt'],
    ['bill', '💡', 'New bill'],
    ['once', '🛍️', 'One-time buy'],
    ['payday', '🗓️', 'New payday'],
    ['receipt', '🧾', 'Add receipt'],
  ];
  openModal(
    'What would you like to add?',
    `<div class="actions">${items.map(([k, icon, t]) => `<button data-add="${k}"><i>${icon}</i>${t}</button>`).join('')}</div>`,
  );
}
function add(kind) {
  modal.close();
  if (kind === 'gastos') {
    tab = 'Home';
    render();
    return openSheet(true);
  }
  if (kind === 'receipt') {
    tab = 'More';
    chosen.More = 'Receipts';
    return render();
  }
  if (kind === 'payday') {
    tab = 'Paydays';
    render();
    return newPayday();
  }
  tab = 'Debts';
  debtTab = kind;
  render();
  debtForm();
}

// ---------- reports ----------
let repMonth = 0,
  repView = 'spend',
  repPage = 0;
const COLORS = ['#e65f9e', '#4d8ff0', '#e59a2f', '#23a98a', '#9b6cf0'];
const monthKey = (offset) => {
  const d = new Date();
  return iso(new Date(d.getFullYear(), d.getMonth() + offset, 1)).slice(0, 7);
};
const spentIn = (m) => S.log.filter((l) => l.d.startsWith(m)).reduce((s, l) => s + l.a, 0);
const bars = (list) => {
  const max = Math.max(1, ...list.map((x) => x[1]));
  return `<div class="week">${list.map(([t, v]) => `<div title="${peso(v)}"><i style="height:${Math.max(4, (v / max) * 80)}px"></i><b>${t}</b></div>`).join('')}</div>`;
};
function report() {
  if (repView === 'save') {
    const next = R.rows.map((r, i) => [S.cuts[i].date.split(',')[0], r.save]).slice(0, 26);
    const rows = [0, 1, 2, 3].map((q) => next.slice(q * 7, q * 7 + 7)).filter((x) => x.length);
    return rows.map((r) => bars(r.map(([d, v]) => [d.replace(' ', '<br>'), v]))).join('');
  }
  const key = monthKey(repMonth);
  const list = S.log
    .map((l, i) => [l, i])
    .filter(([l]) => l.d.startsWith(key))
    .sort((a, b) => b[0].d.localeCompare(a[0].d));
  const total = spentIn(key),
    days = new Set(list.map(([l]) => l.d)).size;
  const cats = {};
  list.forEach(([l]) => (cats[l.cat] = (cats[l.cat] || 0) + l.a));
  let at = 0;
  const slices = Object.values(cats)
    .map((v, n) => `${COLORS[n % 5]} ${at}% ${(at += total ? (v / total) * 100 : 0)}%`)
    .join(',');
  const pages = Math.max(1, Math.ceil(list.length / 5));
  repPage = Math.min(repPage, pages - 1);
  const title = new Date(key + '-01T00:00').toLocaleString('en', {
    month: 'long',
    year: 'numeric',
  });
  const stat = (t, v) => `<div><small>${t}</small><b>${v}</b></div>`;
  return `<div class="pager"><button data-rm="-1" aria-label="Previous month">◀</button><b>${title}</b><button data-rm="1" aria-label="Next month">▶</button></div>
    <div class="stats">${stat('Spent', peso(total))}${stat('Daily average', peso(days ? Math.round(total / days) : 0))}${stat('Days logged', days)}${stat('Vs month before', peso(total - spentIn(monthKey(repMonth - 1))))}</div>
    ${
      total
        ? `<div class="donut" style="background:conic-gradient(${slices})"></div>` +
          Object.entries(cats)
            .map(([c, v], n) => line(`<span style="color:${COLORS[n % 5]}">●</span> ${c}`, peso(v)))
            .join('')
        : ''
    }
    ${bars([-5, -4, -3, -2, -1, 0].map((o) => [new Date(monthKey(o) + '-01T00:00').toLocaleString('en', { month: 'short' }), spentIn(monthKey(o))]))}
    <h2>Entries</h2>${
      list
        .slice(repPage * 5, repPage * 5 + 5)
        .map(
          ([l, i]) =>
            `<div class="row"><span>${l.d.slice(5)} · ${l.cat}${l.note ? ' · ' + esc(l.note) : ''}</span><b>${peso(l.a)}</b><button class="small" data-m2="del" data-i="${i}" aria-label="Delete entry">✕</button></div>`,
        )
        .join('') || '<p class="empty">No entries this month.</p>'
    }
    <div class="pager"><button data-pg="-1" aria-label="Newer">‹</button><span>Page ${repPage + 1} of ${pages}</span><button data-pg="1" aria-label="Older">›</button></div>`;
}

// ---------- themes ----------
// Each theme is [main, accent, background tint]; light and dark are both made from it
const THEMES = {
  Lavender: ['#9b6cf0', '#e59ad8', '#8a5cf0'],
  Ocean: ['#1f9fe0', '#2fd0b0', '#1f7fe0'],
  Sakura: ['#e0558f', '#f59a7a', '#f0609a'],
  Matcha: ['#4f9a5c', '#a7b93f', '#6aa84f'],
  Sunset: ['#ee6c45', '#f5b53d', '#f07040'],
  Berry: ['#c04bc0', '#ef5d78', '#a03090'],
  Midnight: ['#5c6ee8', '#32bdb8', '#26305c'],
};
const THEME_VARS = [
  '--bg',
  '--card',
  '--ink',
  '--mut',
  '--line',
  '--pur',
  '--soft',
  '--two',
  '--bad',
];
function theme() {
  try {
    const saved = JSON.parse(get('t3'));
    // themes saved by the last version were [background, main, accent]
    return saved && saved[0] === saved[0].toLowerCase() && get('t3v') !== '2'
      ? [saved[1], saved[2], saved[1]]
      : saved;
  } catch {
    return null;
  }
}
function keepTheme(colors) {
  put('t3', colors ? JSON.stringify(colors) : '');
  put('t3v', '2');
  paint();
}
function paint() {
  const root = document.documentElement;
  const colors = theme();
  root.removeAttribute('data-c');
  if (!colors) return THEME_VARS.forEach((v) => root.style.removeProperty(v));
  const [main, two, tint] = colors;
  const dark = isDark();
  const mix = (a, p, b) => `color-mix(in srgb, ${a} ${p}%, ${b})`;
  const bg = dark ? mix(tint, 14, '#101016') : mix(tint, 9, '#ffffff');
  const ink = dark ? '#f5f3fa' : '#251f2e';
  const strong = dark ? mix(main, 68, '#ffffff') : mix(main, 78, '#1c1028');
  [
    bg,
    dark ? mix(tint, 22, '#1a1a22') : '#ffffff',
    ink,
    mix(ink, 66, bg),
    mix(main, 32, bg),
    strong,
    mix(main, 17, bg),
    dark ? mix(two, 75, '#ffffff') : mix(two, 85, '#1c1028'),
    dark ? '#ff8fb8' : '#b4235a',
  ].forEach((v, i) => root.style.setProperty(THEME_VARS[i], v));
}
function themeCard() {
  const now = theme() || THEMES.Lavender;
  const swatches = Object.entries(THEMES)
    .map(
      ([name, c]) =>
        `<button data-th="${name}" ${String(now) === String(c) ? 'aria-pressed="true"' : ''} style="background:linear-gradient(135deg,${c[0]},${c[1]})"><span>${name}</span></button>`,
    )
    .join('');
  const mixer = ['Main', 'Accent', 'Background tint']
    .map(
      (label, i) => `<label>${label}<input type="color" data-col="${i}" value="${now[i]}"></label>`,
    )
    .join('');
  return win(
    'themes',
    `<div class="swatches">${swatches}</div><p>Use ☾ / sun at the top for dark or light. Your colors stay.</p><p><b>Mix your own</b></p><div class="mixer">${mixer}</div><button data-th="">Back to default</button>`,
  );
}

SECTIONS.More.History = ['report'];
SECTIONS.More.Tools.push('themes', 'about');
const v3More = views.More;
views.More = () =>
  v3More() +
  win(
    'report',
    tabBar(
      [
        ['spend', 'Spending'],
        ['save', 'Savings'],
      ],
      repView,
      'data-rv',
    ) + report(),
  ) +
  themeCard() +
  win('about', `<p>MochiJar ${VERSION}</p>`);

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.a === 'theme') paint(); // the mode just changed
  if (d.pt) {
    payTab = d.pt;
    render();
  }
  if (d.v3 === 'open') openPayday(+d.i);
  if (d.v3 === 'newpay') newPayday();
  if (d.v3 === 'savepay') savePayday();
  if (d.v3 === 'rmpay') {
    if (!d.ok) {
      d.ok = 1;
      b.textContent = 'Tap again: its logs are deleted too';
    } else removePayday(+d.i);
  }
  if (d.pane) {
    modal.querySelectorAll('.pane').forEach((p, n) => (p.hidden = n !== +d.pane));
    modal
      .querySelectorAll('[data-pane]')
      .forEach((x) => x.toggleAttribute('aria-current', x === b));
  }
  if (d.add) add(d.add);
  if (d.rv) {
    repView = d.rv;
    render();
  }
  if (d.rm) {
    repMonth = Math.min(0, repMonth + +d.rm);
    repPage = 0;
    render();
  }
  if (d.pg) {
    repPage = Math.max(0, repPage + +d.pg);
    render();
  }
  if (d.th !== undefined) {
    keepTheme(THEMES[d.th]);
    render();
  }
});
app.addEventListener('change', (e) => {
  if (e.target.dataset.col === undefined) return;
  const colors = [...app.querySelectorAll('[data-col]')].map((x) => x.value);
  keepTheme(colors);
});
paint();
matchMedia('(prefers-color-scheme:dark)').addEventListener?.('change', () => {
  paint();
  render();
});
render();
