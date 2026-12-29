// Whimsy jars, coin drops, confetti and little animations
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const TINTS = ['#e65f9e', '#4d8ff0', '#e59a2f', '#23a98a', '#9b6cf0'];
const full = (j) => (j.goal ? Math.min(1, Math.max(0, j.have / j.goal)) : 0);

function jarArt(j, i) {
  const fill = full(j);
  const top = 112 - fill * 84;
  const tint = TINTS[i % TINTS.length];
  const coins = [34, 58, 46, 68, 27]
    .slice(0, Math.ceil(fill * 5))
    .map(
      (x, n) =>
        `<circle class="coin" cx="${x}" cy="${104 - n * 4}" r="6" style="animation-delay:-${n * 0.6}s"/>`,
    )
    .join('');
  return `<svg viewBox="0 0 100 124" class="jar" aria-hidden="true">
    <defs><clipPath id="glass${i}"><path d="M28 22h44v6c12 5 18 13 18 26v46c0 11-8 18-19 18H29c-11 0-19-7-19-18V54c0-13 6-21 18-26z"/></clipPath></defs>
    <g clip-path="url(#glass${i})">${fill ? `<path class="wave" fill="${tint}" opacity=".75" d="M-100 ${top}q25 -7 50 0t50 0t50 0t50 0V130H-100z"/>` : ''}${coins}</g>
    <path fill="none" stroke="currentColor" stroke-width="3" d="M28 22h44v6c12 5 18 13 18 26v46c0 11-8 18-19 18H29c-11 0-19-7-19-18V54c0-13 6-21 18-26z"/>
    <path fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55" d="M20 58v34"/>
    <rect x="25" y="8" width="50" height="15" rx="6" fill="#c99a6b"/>
    <text x="50" y="76" text-anchor="middle">${fill >= 1 ? '★' : '◕‿◕'}</text></svg>`;
}

function confetti() {
  if (calm()) return;
  for (let n = 0; n < 36; n++) {
    const bit = document.createElement('i');
    bit.className = 'confetti';
    bit.style.cssText = `left:${Math.random() * 100}%;background:${TINTS[n % 5]};animation-delay:${Math.random() * 0.4}s`;
    (modal.open ? modal : document.body).append(bit);
    setTimeout(() => bit.remove(), 2400);
  }
}

function openJar(i, dropped) {
  const j = S.jars[i];
  openModal(
    esc(j.name ?? j.n),
    `<div class="bigjar">${jarArt(j, i)}${dropped ? '<span class="drop">🪙</span>' : ''}</div>
    <p class="jarsum">${peso(j.have)} of ${peso(j.goal)}</p>
    <label>Amount<input id="j-amt" type="number" inputmode="decimal" min="0"></label>
    <div class="grid"><button class="go" data-j="in" data-i="${i}">Drop in</button><button data-j="out" data-i="${i}">Take out</button></div>
    <p id="j-msg" role="status">${(j.history || [])
      .slice(-3)
      .reverse()
      .map((h) => `${h.d}: ${h.a > 0 ? '+' : '−'}${peso(Math.abs(h.a))}`)
      .join('<br>')}</p>
    <div class="grid"><label>Name<input id="j-name" value="${esc(j.n)}"></label><label>Goal<input id="j-goal" type="number" inputmode="decimal" value="${j.goal}"></label></div>
    <button data-j="edit" data-i="${i}">Save name and goal</button><button class="danger" data-j="del" data-i="${i}">Delete jar</button>`,
  );
}

const jarRender = render;
let lastTab = '';
render = () => {
  jarRender();
  const pad = app.querySelector('[data-w="goal_jars.txt"] .pad');
  if (pad) {
    pad.closest('.win').parentElement.prepend(pad.closest('.win')); // jars come first
    pad.innerHTML = `<div class="shelf">${S.jars.map((j, i) => `<button data-j="open" data-i="${i}">${jarArt(j, i)}<b>${esc(j.n)}</b><small>${Math.round(full(j) * 100)}%</small></button>`).join('')}<button data-j="new"><span class="plus">+</span><b>New jar</b></button></div>`;
  }
  // cards pop in one after another, only when the screen changes
  if (lastTab !== tab)
    app.querySelectorAll('.in > :not([hidden])').forEach((el, n) => {
      el.classList.add('pop');
      el.style.animationDelay = n * 60 + 'ms';
    });
  lastTab = tab;
};

const basePayday = openPayday;
openPayday = (i) => {
  basePayday(i);
  modal
    .querySelector('.pane')
    ?.insertAdjacentHTML(
      'beforeend',
      field('Actually saved (blank = as planned)', `cuts.${i}.actual`, S.cuts[i].actual ?? ''),
    );
};

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const { j: action, i } = b.dataset;
  if (b.dataset.a === 'pay') confetti();
  if (!action) return;
  if (action === 'new') {
    S.jars.push({ n: 'New jar', goal: 1000, have: 0 });
    save();
    return openJar(S.jars.length - 1);
  }
  const jar = S.jars[i];
  if (action === 'open') return openJar(+i);
  if (action === 'del') {
    if (!b.dataset.ok) {
      b.dataset.ok = 1;
      b.textContent = 'Tap again to delete';
      return;
    }
    S.jars.splice(i, 1);
    save();
    return modal.close();
  }
  if (action === 'edit') {
    jar.n = document.getElementById('j-name').value.trim() || jar.n;
    jar.goal = +document.getElementById('j-goal').value || jar.goal;
  } else {
    const amount = +document.getElementById('j-amt').value;
    if (!(amount > 0) || (action === 'out' && amount > jar.have)) {
      document.getElementById('j-msg').textContent =
        action === 'out' ? 'That’s more than the jar holds.' : 'Type an amount first ♡';
      return;
    }
    const change = action === 'in' ? amount : -amount;
    const before = full(jar);
    jar.have = Math.round((jar.have + change) * 100) / 100;
    (jar.history ||= []).push({ d: iso(new Date()), a: change });
    navigator.vibrate?.(30);
    save();
    openJar(+i, change > 0);
    if (before < 1 && full(jar) >= 1) confetti();
    return;
  }
  save();
  openJar(+i);
});

// the + button steps aside while you scroll down
let lastY = 0;
addEventListener(
  'scroll',
  () => {
    document.body.classList.toggle('scrolling', scrollY > lastY && scrollY > 60);
    lastY = scrollY;
  },
  { passive: true },
);
render();
