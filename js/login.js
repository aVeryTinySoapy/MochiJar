// Login screen. Runs even offline, so the app can always be opened
document.body.insertAdjacentHTML(
  'beforeend',
  `<div id="login" hidden><img src="${A.wiz}" alt=""><h2>MochiJar</h2><p>Sign in to keep your savings synced ♡</p><button class="go" data-y="in">Sign in with Google</button><button data-y="skip">Use without signing in</button><p id="lm" role="status"></p></div>`,
);
try {
  login.hidden = !!(localStorage.getItem(KEY + 'skip') || localStorage.getItem(KEY + 'uid'));
} catch (e) {
  login.hidden = false;
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-y=skip]')) {
    login.hidden = true;
    try {
      localStorage.setItem(KEY + 'skip', '1');
    } catch (x) {}
  }
});
// Runs even offline, so unsynced edits are remembered
window.syncState = 'Not signed in.';
{
  const local = save;
  save = () => {
    local();
    try {
      localStorage.setItem(KEY + 'dirty', '1');
    } catch (e) {}
    window.cloudPush?.();
  };
}
{
  const base = views.Settings;
  views.Settings = () =>
    win(
      'sync.txt',
      `<p id="ss" role="status">${esc(window.syncState)}</p><div class="grid"><button data-y="in">Sign in with Google</button><button data-y="out">Sign out</button></div>`,
    ) + base();
}
