// Pop-up editors for paydays and payments, plus receipt uploads
document.body.insertAdjacentHTML('beforeend', '<dialog id="modal"></dialog>');
const modal = document.getElementById('modal');
const TYPES = { debt: ['Debts', '💳'], bill: ['Bills', '💡'], once: ['One-time', '🛍️'] };
const typeOf = (d) => d.type || (set(d.bal) ? 'debt' : 'bill');
const money = (v) => Math.round(v * 100) / 100;
let debtTab = 'debt';

function openModal(title, html) {
  modal.innerHTML = `<div class="mhead"><b>${title}</b><button data-md="close" aria-label="Close">✕</button></div>${html}`;
  if (!modal.open) modal.showModal();
}
modal.addEventListener('close', () => render());

SECTIONS.Debts = {};
views.Debts = () => {
  const cards = S.debts
    .filter((d) => typeOf(d) === debtTab)
    .map((d) => {
      const paid = R.paid[d.id];
      const owed = money(d.bal - paid);
      const next = S.cuts.findIndex((c, i) => !c.paid && R.rows[i].amt[d.id] > 0);
      const sub =
        next < 0
          ? 'Nothing scheduled'
          : `${peso(R.rows[next].amt[d.id])} on ${esc(S.cuts[next].date)}`;
      return `<button class="card ${debtTab}" data-md="edit" data-id="${d.id}"><i>${TYPES[debtTab][1]}</i><span><b>${esc(d.name)}</b><small>${d.kind && debtTab === 'debt' ? d.kind + ' · ' : ''}${sub}</small>${debtTab === 'debt' ? `<meter max="${d.bal || 1}" value="${paid}"></meter>` : ''}</span><em>${debtTab === 'bill' ? peso(d.rate) : owed <= 0 ? 'Paid 🎉' : peso(owed)}</em></button>`;
    })
    .join('');
  const tabs = Object.entries(TYPES)
    .map(
      ([k, [name]]) =>
        `<button data-md="tab" data-id="${k}" ${k === debtTab ? 'aria-current="true"' : ''}>${name}</button>`,
    )
    .join('');
  return `<div class="tabs">${tabs}</div>${cards || '<p class="empty">Nothing here yet ✿</p>'}<button class="go" data-md="new">Add ${{ debt: 'debt', bill: 'bill', once: 'purchase' }[debtTab]}</button>`;
};

function debtForm(d) {
  const type = d ? typeOf(d) : debtTab;
  const input = (id, label, value, kind = 'number') =>
    `<label>${label}<input id="${id}" type="${kind}" ${kind === 'number' ? 'inputmode="decimal" step="any" min="0"' : ''} value="${esc(value ?? '')}"></label>`;
  const select = (id, label, options, value) =>
    `<label>${label}<select id="${id}">${options.map(([v, t]) => `<option value="${v}" ${String(v) === String(value) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  const paydays = S.cuts
    .map((c, i) => [i + 1, esc(c.date)])
    .filter(([i]) => S.cuts[i - 1].k !== 'b');
  const firstOpen =
    Math.max(
      0,
      S.cuts.findIndex((c) => !c.paid),
    ) + 1;
  openModal(
    `${d ? 'Edit' : 'New'} ${type === 'once' ? 'purchase' : type}`,
    `<div class="form">${input('f-name', 'Name', d?.name, 'text')}
    ${
      type === 'debt'
        ? select(
            'f-kind',
            'Kind',
            [
              ['Loan', 'Loan'],
              ['PayLater', 'PayLater'],
              ['Credit', 'Credit'],
            ],
            d?.kind,
          ) + input('f-bal', 'Remaining balance now', d ? money(d.bal - R.paid[d.id]) : '')
        : ''
    }
    ${input('f-rate', type === 'once' ? 'Price' : 'Pay each scheduled payday', d?.rate)}
    ${
      type === 'once'
        ? ''
        : select(
            'f-when',
            'Schedule',
            [
              ['all', 'Every payday'],
              ['a', '15th only'],
              ['e', '30th only'],
            ],
            d?.when,
          )
    }
    ${select('f-from', type === 'once' ? 'Pay on' : 'Starting', paydays, d?.from ?? firstOpen)}</div>
    <p id="f-msg" role="status"></p><button class="go" data-md="save" data-id="${d?.id ?? ''}">Save</button>
    ${d ? `<button class="danger" data-md="remove" data-id="${d.id}">Delete</button>` : ''}`,
  );
  modal.dataset.type = type;
}

function saveDebt(id) {
  const type = modal.dataset.type;
  const value = (k) => document.getElementById('f-' + k)?.value ?? '';
  const name = value('name').trim();
  const rate = +value('rate');
  if (!name || !(rate > 0) || (type === 'debt' && value('bal') === '')) {
    document.getElementById('f-msg').textContent = 'Fill in the name and amounts first ♡';
    return;
  }
  let d = S.debts.find((x) => x.id === id);
  if (d)
    S.cuts.forEach((c, i) => c.paid && (c.o[d.id] = R.rows[i].amt[d.id])); // keep paid history
  else S.debts.push((d = { id: 'd' + Date.now() }));
  R = calc();
  const paid = R.paid[d.id] || 0;
  Object.assign(d, {
    name,
    type,
    rate,
    kind: value('kind'),
    when: value('when') || 'all',
    from: +value('from'),
    bal: type === 'bill' ? '' : type === 'once' ? rate : money(+value('bal') + paid),
  });
  save();
  modal.close();
}

// Inputs inside the payday pop-up
modal.addEventListener('input', (e) => {
  const el = e.target;
  if (!el.dataset.p) return;
  const keys = el.dataset.p.split('.');
  const last = keys.pop();
  const target = keys.reduce((o, k) => o[k], S);
  let v = el.type === 'checkbox' ? el.checked : el.value;
  if (el.type === 'number')
    v =
      v === ''
        ? ['save', 'actual'].includes(last) || keys.includes('days') || keys.includes('o')
          ? ''
          : 0
        : +v;
  target[last] = v;
  save();
  R = calc();
  modal.querySelectorAll('[data-t]').forEach((x) => (x.innerHTML = totals(+x.dataset.t)));
});

// Receipts stay on this device (too large for the synced data)
const receiptDb = new Promise((done, fail) => {
  if (!window.indexedDB) return fail();
  const open = indexedDB.open('mochijar', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('receipts', { keyPath: 'id' });
  open.onsuccess = () => done(open.result);
  open.onerror = fail;
});
receiptDb.catch(() => {});
async function receipts(mode, action) {
  const db = await receiptDb;
  return new Promise((done, fail) => {
    const request = action(db.transaction('receipts', mode).objectStore('receipts'));
    request.onsuccess = () => done(request.result);
    request.onerror = fail;
  });
}
let shelf = [];
async function loadReceipts() {
  shelf = (await receipts('readonly', (s) => s.getAll())).reverse();
  const box = document.getElementById('shelf');
  if (box) box.innerHTML = thumbs();
}
const thumbs = () =>
  shelf
    .map(
      (r) =>
        `<button data-md="view" data-id="${r.id}"><img src="${r.image}" alt=""><small>${esc(r.name)}<br>${r.date}</small></button>`,
    )
    .join('') || '<p class="empty">No receipts yet 🧾</p>';

async function addReceipt(file) {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = picture.width * scale;
  canvas.height = picture.height * scale;
  canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
  const name = document.getElementById('r-name').value.trim() || 'Receipt';
  const item = {
    id: Date.now(),
    name,
    date: iso(new Date()),
    image: canvas.toDataURL('image/jpeg', 0.75),
  };
  await receipts('readwrite', (s) => s.put(item));
  await loadReceipts();
  showPill('Receipt saved 🧾', 'ok');
}

SECTIONS.More.Receipts = ['receipts.txt'];
const receiptMore = views.More;
views.More = () =>
  receiptMore() +
  win(
    'receipts.txt',
    `<label>What is it for?<input id="r-name" maxlength="40"></label><label class="upload">📷 Upload receipt<input id="r-file" type="file" accept="image/*"></label><p>Saved on this device only.</p><div id="shelf">${thumbs()}</div>`,
  );
app.addEventListener('change', (e) => {
  if (e.target.id === 'r-file' && e.target.files[0])
    addReceipt(e.target.files[0]).catch(() => showPill('Couldn’t save that picture', 'off'));
});

document.addEventListener('click', (e) => {
  const summary = e.target.closest('#app details[data-i] > summary');
  if (summary) {
    e.preventDefault();
    const i = +summary.parentElement.dataset.i;
    return openModal(esc(S.cuts[i].date), body(i));
  }
  const b = e.target.closest('[data-md]');
  if (!b) return;
  const { md, id } = b.dataset;
  if (md === 'close') modal.close();
  if (md === 'tab') {
    debtTab = id;
    render();
  }
  if (md === 'new') debtForm();
  if (md === 'edit') debtForm(S.debts.find((d) => d.id === id));
  if (md === 'save') saveDebt(id);
  if (md === 'view') {
    const r = shelf.find((x) => x.id === +id);
    openModal(
      esc(r.name),
      `<img class="full" src="${r.image}" alt="Receipt"><a class="go" download="receipt-${r.date}.jpg" href="${r.image}">Download</a><button class="danger" data-md="drop" data-id="${r.id}">Delete</button>`,
    );
  }
  if (md === 'remove' || md === 'drop') {
    if (!b.dataset.ok) {
      b.dataset.ok = 1;
      b.textContent = 'Tap again to delete';
      return;
    }
    if (md === 'drop')
      return receipts('readwrite', (s) => s.delete(+id))
        .then(loadReceipts)
        .then(() => modal.close());
    S.debts = S.debts.filter((d) => d.id !== id);
    S.cuts.forEach((c) => delete c.o[id]);
    save();
    modal.close();
  }
});
render();
loadReceipts().catch(() => {});
