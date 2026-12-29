// Greeting, goal ring, weekly bars and the slide-up logging drawer
document.body.insertAdjacentHTML(
  'beforeend',
  '<button id="fab" aria-label="Log gastos">+</button><div id="shade"></div><div id="sheet" role="dialog" aria-label="Log gastos"><button id="grip" aria-label="Close"></button><div id="slot"></div></div>',
);
let logCount = 0; // entries when the drawer opened
const openSheet = (open) => {
  if (open) logCount = S.log.length;
  document.body.classList.toggle('open', open);
};

function dashboard() {
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const goal = R.rows.reduce((s, r) => s + r.save, 0);
  const percent = goal ? Math.round((saved() / goal) * 100) : 0;
  const days = [...Array(7)].map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + i);
    const key = iso(d);
    const spent = S.log.filter((l) => l.d === key).reduce((s, l) => s + l.a, 0);
    return { d, spent, logged: S.log.some((l) => l.d === key) };
  });
  const max = Math.max(S.cap, ...days.map((x) => x.spent));
  const bars = days
    .map(
      (x) =>
        `<div class="${x.logged ? 'on' : ''}" title="${peso(x.spent)}"><i style="height:${Math.max(4, (x.spent / max) * 70)}px"></i><b>${'SMTWTFS'[x.d.getDay()]}</b></div>`,
    )
    .join('');
  return (
    `<h2>${hello}, Wyn ☾</h2>` +
    win(
      'goal',
      `<div class="ring" style="--p:${percent}">${percent}%</div><p style="text-align:center">${peso(saved())} of ${peso(goal)}</p>`,
    ) +
    win('this week', `<b>${streak()} day streak 🔥</b><div class="week">${bars}</div>`)
  );
}

const sheetRender = render;
render = () => {
  const slot = document.getElementById('slot');
  slot.innerHTML = '';
  sheetRender();
  if (tab !== 'Home') return openSheet(false);
  app.querySelector('.in')?.insertAdjacentHTML('afterbegin', dashboard());
  // the logging card lives in the drawer
  const card = document.getElementById('qa')?.closest('.win');
  if (card) slot.append(card);
};

document.addEventListener(
  'click',
  (e) => {
    if (e.target.id === 'shade' || e.target.id === 'grip') return openSheet(false);
    const button = e.target.closest('button');
    if (button?.id === 'fab') {
      if (tab !== 'Home') {
        tab = 'Home';
        render();
      }
      return openSheet(true);
    }
    if (button?.dataset.a === 'log' || button?.dataset.m2 === 'zero') {
      setTimeout(() => S.log.length > logCount && openSheet(false));
    }
  },
  true,
);
addEventListener('keydown', (e) => e.key === 'Escape' && openSheet(false));
render();
