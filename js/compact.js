// Less scrolling: each screen shows one small section at a time, entries can be deleted in place
const SECTIONS = {
  Home: {
    Today: ['entries', 'this week', 'room'],
    Calendar: ['calendar', 'entries'],
    Money: ['goal', 'savings', 'next_payday', 'year'],
    Extras: ['handaan', 'reminder', 'streak'],
  },
  More: {
    Entries: ['recap', 'recent', 'where_it_goes'],
    Goals: ['goal_jars', 'can_i_buy', 'badges'],
    App: ['make_it_yours', 'export', 'backup_file'],
  },
  Paydays: { Next: [], Later: [], Paid: [] },
};
SECTIONS.Settings = { Account: ['sync'], Rules: ['settings'], Backup: ['backup'] };
const open = { Settings: 'Account', Home: 'Today', More: 'Entries', Paydays: 'Next' };

function entriesCard() {
  const day = pick || iso(new Date());
  const rows = S.log
    .map((x, i) => [x, i])
    .filter(([x]) => x.d === day)
    .map(
      ([x, i]) =>
        `<div class="row"><span>${x.cat}${x.note ? ' · ' + esc(x.note) : ''}</span><b>${peso(x.a)}</b><button class="small" data-m2="del" data-i="${i}" aria-label="Delete entry">✕</button></div>`,
    )
    .join('');
  return win(
    'entries',
    `<b>${day === iso(new Date()) ? 'Today' : day}</b>${rows || '<p>No entries yet. Tap + to add one.</p>'}`,
  );
}
const nameOf = (el) => {
  if (el.matches('.room, #say, .acts')) return 'room';
  return el
    .querySelector('.bar')
    ?.textContent.replace(/^~\/wyn\//, '')
    .replace('.txt', '')
    .trim();
};

function foldDebts() {
  app.querySelectorAll('.in > .win').forEach((card) => {
    const name = card.querySelector('b');
    if (!card.querySelector('[data-d]') || !name) return;
    const fold = document.createElement('details');
    fold.innerHTML = '<summary></summary>';
    fold.firstChild.append(name);
    fold.append(card.firstElementChild);
    card.replaceWith(fold);
  });
}

function arrange() {
  if (tab === 'Debts') return foldDebts();
  const sections = SECTIONS[tab];
  const box = app.querySelector('.in');
  if (!sections || !box) return;
  const current = open[tab];
  if (tab === 'Home') {
    const greeting = box.querySelector('h2');
    if (greeting) greeting.insertAdjacentHTML('afterend', entriesCard());
    else box.insertAdjacentHTML('afterbegin', entriesCard());
  }
  if (tab === 'Paydays') {
    let waiting = 0;
    box.querySelectorAll('details').forEach((d) => {
      const paid = S.cuts[d.dataset.i].paid;
      const group = paid ? 'Paid' : waiting++ < 4 ? 'Next' : 'Later';
      d.hidden = group !== current;
    });
  } else {
    [...box.children].forEach((el) => {
      const name = nameOf(el);
      el.hidden = name ? !sections[current].includes(name) : current !== Object.keys(sections)[0];
    });
  }
  // friendlier card titles
  box.querySelectorAll('.bar').forEach((bar) => {
    const title = nameOf(bar.parentElement).replace(/_/g, ' ');
    bar.textContent = title[0].toUpperCase() + title.slice(1);
  });
  const chips = Object.keys(sections)
    .map((s) => `<button data-s="${s}" aria-pressed="${s === current}">${s}</button>`)
    .join('');
  box.insertAdjacentHTML('beforebegin', `<div class="seg">${chips}</div>`);
}

const compactRender = render;
render = () => {
  compactRender();
  arrange();
};
document.addEventListener('click', (e) => {
  const chip = e.target.closest('[data-s]');
  if (!chip) return;
  open[tab] = chip.dataset.s;
  render();
  scrollTo(0, 0);
});
render();
