// Touch animations for phones: ripples, screen slides and drag-to-close
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

// a ripple where your finger lands
addEventListener(
  'pointerdown',
  (e) => {
    const button = e.target.closest('button');
    if (!button || still()) return;
    const dot = document.createElement('i');
    dot.className = 'ripple';
    dot.style.cssText = `left:${e.clientX}px;top:${e.clientY}px`;
    (modal.open ? modal : document.body).append(dot);
    setTimeout(() => dot.remove(), 500);
  },
  { passive: true },
);

// screens slide in from the side you are heading to
let previous = 0;
const motionRender = render;
render = () => {
  motionRender();
  const now = Object.keys(views).indexOf(tab);
  const box = app.querySelector('.in');
  if (box && now !== previous && !still()) {
    box.animate(
      [
        { opacity: 0, transform: `translateX(${now > previous ? 40 : -40}px)` },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 280, easing: 'cubic-bezier(.2,.8,.3,1)' },
    );
  }
  previous = now;
};

// pull the handle or title of a pop-up or drawer down to close it
function draggable(panel, handle, close) {
  let start = null,
    moved = 0;
  panel.addEventListener(
    'touchstart',
    (e) => {
      start =
        e.target.closest(handle) && !e.target.closest('[data-md=close]')
          ? e.touches[0].clientY
          : null;
      moved = 0;
    },
    { passive: true },
  );
  panel.addEventListener(
    'touchmove',
    (e) => {
      if (start === null) return;
      moved = Math.max(0, e.touches[0].clientY - start);
      panel.style.translate = `0 ${moved}px`;
      e.preventDefault();
    },
    { passive: false },
  );
  panel.addEventListener('touchend', () => {
    if (start === null) return;
    panel.style.translate = '';
    if (moved > 90) close();
    start = null;
  });
}
draggable(modal, '.mhead', () => modal.close());
draggable(document.getElementById('sheet'), '#grip', () => openSheet(false));
render();

// no pinch zoom in the installed app (the browser version can still zoom)
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) {
  document.querySelector('meta[name=viewport]').content =
    'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover';
  // iPhone ignores the line above, so block the gesture too
  document.documentElement.style.touchAction = 'pan-x pan-y';
  for (const type of ['gesturestart', 'gesturechange'])
    document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
  addEventListener('touchmove', (e) => e.touches.length > 1 && e.preventDefault(), {
    passive: false,
  });
}
