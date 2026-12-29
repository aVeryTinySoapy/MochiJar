// Live feedback: connection status, loading states, count-up, swipe and vibration
document.body.insertAdjacentHTML('beforeend', '<div id="pill" role="status" hidden></div>');
let pillTimer;
function showPill(text, kind, stay) {
  const pill = document.getElementById('pill');
  clearTimeout(pillTimer);
  pill.textContent = text;
  pill.className = kind;
  pill.hidden = false;
  if (!stay) pillTimer = setTimeout(() => (pill.hidden = true), 2500);
}
const signedIn = () => !window.syncState.startsWith('Not signed in');
function offline() {
  const later = get('uid') ? 'will sync when you’re back' : 'saved on this device';
  showPill(`Offline · ${later} ☁`, 'off', true);
}
addEventListener('offline', offline);
addEventListener('online', () =>
  showPill(signedIn() ? 'Back online · syncing…' : 'Back online ✿', 'busy'),
);
// firebase.js announces every sync change
addEventListener('sync', (e) => {
  if (!navigator.onLine) return offline();
  const text = e.detail;
  if (text.startsWith('Synced')) showPill('Synced ✿', 'ok');
  else if (text.includes('Syncing')) showPill('Syncing…', 'busy', true);
  else if (/failed|error/i.test(text)) showPill(text, 'off');
});

const liveSave = save;
save = () => {
  liveSave();
  if (!navigator.onLine) offline();
  else showPill(signedIn() ? 'Saved · syncing…' : 'Saved ✓', signedIn() ? 'busy' : 'ok');
};

// Savings number counts up when Home opens
let shownTab = '';
const liveRender = render;
render = () => {
  liveRender();
  const big = document.getElementById('big');
  const fresh = shownTab !== tab;
  shownTab = tab;
  if (!fresh || !big || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const total = saved();
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / 700);
    big.textContent = peso(Math.round(total * t));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

document.addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  if (button.dataset.a === 'log') navigator.vibrate?.(30);
  // Spinner while Google works
  if (button.dataset.y === 'in' || ['set', 'remove'].includes(button.dataset.r)) {
    if (!navigator.onLine) return showPill('You’re offline. Try again when connected.', 'off');
    button.classList.add('loading');
    setTimeout(() => button.classList.remove('loading'), 6000);
  }
});

// Swipe left or right to change tabs
let from;
app.addEventListener(
  'touchstart',
  (e) => {
    from = e.target.closest('input,select,textarea,.cal') ? null : e.touches[0];
  },
  { passive: true },
);
app.addEventListener('touchend', (e) => {
  if (!from) return;
  const dx = e.changedTouches[0].clientX - from.clientX;
  const dy = e.changedTouches[0].clientY - from.clientY;
  if (Math.abs(dx) < 90 || Math.abs(dy) > 60) return;
  const tabs = Object.keys(views);
  const next = tabs[tabs.indexOf(tab) + (dx < 0 ? 1 : -1)];
  if (!next) return;
  tab = next;
  render();
  scrollTo(0, 0);
});

document.getElementById('splash')?.remove();
if (!navigator.onLine) offline();
render();
