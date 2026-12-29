// Short sections instead of long scrolling, entry lists with delete, personal name
const SECTIONS = {
  Home: {
    Today: ['.hello', 'this week', 'today', 'next_payday.txt', 'reminder.txt', 'streak.txt'],
    Calendar: ['calendar.txt', 'day'],
    Mochi: ['.room', '.acts', 'goal', 'savings.txt'],
    Plan: ['start_here.txt', 'handaan.txt', 'year.txt'],
  },
  Paydays: { Upcoming: [], Paid: [] },
  Debts: { Debts: [], Bills: [] },
  More: {
    History: ['recent.txt', 'recap.txt', 'where_it_goes.txt'],
    Jars: ['goal_jars.txt', 'can_i_buy.txt', 'badges.txt'],
    Tools: ['make_it_yours.txt', 'export.txt', 'backup_file.txt'],
  },
};
const chosen = {};

function entryList(date) {
  const rows = S.log
    .map((x, i) => [x, i])
    .filter(([x]) => x.d === date)
    .map(
      ([x, i]) =>
        `<div class="row"><span>${x.cat}${x.note ? ' · ' + esc(x.note) : ''}</span><b>${peso(x.a)}</b><button class="small" data-m2="del" data-i="${i}" aria-label="Delete entry">✕</button></div>`,
    );
  return rows.join('') || '<p>Nothing logged yet. Tap + to add.</p>';
}

function arrange() {
  const box = app.querySelector('.in');
  const names = Object.keys(SECTIONS[tab] || {});
  if (!box || !names.length) return;
  const active = (chosen[tab] ||= names[0]);
  const wanted = SECTIONS[tab][active];
  if (tab === 'Home') {
    box.querySelector(':scope > h2')?.classList.add('hello');
    box.insertAdjacentHTML('beforeend', win('today', entryList(iso(new Date()))));
    const grid = box.querySelector('.cal');
    while (grid?.nextSibling) grid.nextSibling.remove();
    box.insertAdjacentHTML(
      'beforeend',
      win('day', `<b>${pick || iso(new Date())}</b>${entryList(pick || iso(new Date()))}`),
    );
  }
  [...box.children].forEach((el, i) => {
    let show = true;
    if (tab === 'Home') {
      show =
        el.id === 'say'
          ? active === 'Mochi'
          : wanted.some((w) => (w[0] === '.' ? el.matches(w) : el.dataset.w === w));
    } else if (tab === 'More') {
      show = wanted.includes(el.dataset.w);
    } else if (tab === 'Paydays' && el.matches('details')) {
      show = S.cuts[el.dataset.i].paid === (active === 'Paid');
    } else if (tab === 'Debts' && el.matches('.win')) {
      const debt = S.debts[el.querySelector('[data-d]').dataset.d];
      show = set(debt.bal) === (active === 'Debts');
      const grid = el.querySelector('.grid:last-of-type');
      const fold = document.createElement('details');
      fold.className = 'fold';
      fold.innerHTML = '<summary>Edit or remove</summary>';
      grid.replaceWith(fold);
      fold.append(grid);
    }
    el.hidden = !show;
  });
  box.insertAdjacentHTML(
    'beforebegin',
    `<div class="tabs">${names.map((n) => `<button data-s="${n}" ${n === active ? 'aria-current="true"' : ''}>${n}</button>`).join('')}</div>`,
  );
}

const sectionRender = render;
render = () => {
  sectionRender();
  arrange();
  if (tab === 'Settings') {
    app
      .querySelector('.in')
      .insertAdjacentHTML(
        'afterbegin',
        win('your name', field('What should Mochi call you?', 'name', S.name || '', 'text')),
      );
  }
  const hello = app.querySelector('.hello');
  if (hello) hello.textContent = hello.textContent.replace('Wyn', S.name || 'friend');
};

document.addEventListener('click', (e) => {
  const section = e.target.closest('[data-s]');
  if (!section) return;
  chosen[tab] = section.dataset.s;
  if (section.dataset.s !== 'Calendar') pick = '';
  render();
  scrollTo(0, 0);
});
render();
