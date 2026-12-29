// Google sign-in and cloud sync

import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyD5k2hvtLirF5jVQ6LAqgm1QkASlG61yxo",
  authDomain: "mochijar-bd4f7.firebaseapp.com",
  projectId: "mochijar-bd4f7",
  storageBucket: "mochijar-bd4f7.firebasestorage.app",
  messagingSenderId: "176101459617",
  appId: "1:176101459617:web:74914c8be44801da6012e0",
  measurementId: "G-K7YXKNF118"
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app),
  db = getFirestore(app);
const get = (k) => localStorage.getItem(KEY + k) || '',
  put = (k, v) => localStorage.setItem(KEY + k, v);
const status = (t) => {
  dispatchEvent(new CustomEvent('sync', { detail: t }));
  window.syncState = t;
  const e = document.getElementById('ss');
  if (e) e.textContent = t;
};
const blank = (s) => {
  const x = JSON.parse(s);
  return !x.debts.length && !x.cuts.some((c) => c.gross || c.days.some((d) => d !== ''));
};
let ref,
  stop,
  timer,
  ready = false,
  asking = false;

async function push() {
  clearTimeout(timer);
  const data = JSON.stringify(S),
    at = String(Date.now());
  if (!ref || !ready || asking || blank(data)) return;
  try {
    put('at', at);
    await setDoc(ref, { data, at });
    if (JSON.stringify(S) === data) put('dirty', '');
    status('Synced ✿');
  } catch (e) {
    status('Saved on this device. Sync failed: ' + e.code);
  }
}
window.cloudPush = () => {
  clearTimeout(timer);
  timer = setTimeout(push, 1500);
};

function use(c) {
  put('before', JSON.stringify(S));
  S = JSON.parse(c.data);
  localStorage.setItem(KEY, c.data);
  put('at', c.at);
  put('dirty', '');
  render();
  status('Synced ✿');
}
function ask(c) {
  asking = true;
  document.getElementById('clash')?.remove();
  document.body.insertAdjacentHTML(
    'beforeend',
    '<div id="clash"><b>This device and the cloud have different data.</b><span>Which one should MochiJar keep? The other one gets replaced.</span><button id="kc">Use cloud data</button><button id="kd">Use this device’s data</button></div>',
  );
  const done = () => {
    asking = false;
    document.getElementById('clash').remove();
  };
  kc.onclick = () => {
    done();
    use(c);
  };
  kd.onclick = () => {
    done();
    push();
  };
}

function receive(snap) {
  if (snap.metadata.hasPendingWrites || (snap.metadata.fromCache && !snap.exists())) return;
  ready = true;
  const c = snap.data(),
    mine = JSON.stringify(S);
  if (!c) return push();
  if (c.data === mine) {
    put('at', c.at);
    put('dirty', '');
    return status('Synced ✿');
  }
  if (blank(mine)) return use(c);
  if (c.at === get('at')) return push();
  if (get('dirty')) return ask(c);
  use(c);
}

onAuthStateChanged(auth, (u) => {
  stop?.();
  ready = false;
  ref = null;
  if (!u) {
    login.hidden = !!get('skip');
    return status('Not signed in.');
  }
  login.hidden = true;
  if (get('uid') !== u.uid) {
    put('uid', u.uid);
    put('at', '');
    put('dirty', '1');
  }
  ref = doc(db, 'users', u.uid);
  status('Signed in as ' + u.email + '. Syncing…');
  stop = onSnapshot(ref, { includeMetadataChanges: true }, receive, (e) =>
    status('Sync error: ' + e.code),
  );
});
document.addEventListener('click', (e) => {
  const y = e.target.closest('button')?.dataset.y;
  if (y === 'in')
    signInWithPopup(auth, new GoogleAuthProvider()).catch((x) => {
      status('Sign-in failed: ' + x.code);
      lm.textContent = 'Sign-in failed: ' + x.code;
    });
  if (y === 'out') {
    put('skip', '');
    signOut(auth);
  }
});
addEventListener('online', () => {
  if (get('dirty')) push();
});
