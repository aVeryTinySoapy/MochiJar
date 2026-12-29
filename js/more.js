// Notes, no-spend days, deleting entries, monthly recap, badges, backup file
const extraRender = render;
render = () => {
  extraRender();
  const box = app.querySelector('.in');
  if (tab === 'Home') {
    const amount = document.getElementById('qa');
    amount?.parentElement.insertAdjacentHTML(
      'afterend',
      '<label>Note (optional)<input id="qn" maxlength="60"></label><button data-m2="zero">No-spend day ✿</button>',
    );
  }
  if (tab !== 'More') return;
  const month = (offset) => {
    const d = new Date();
    return iso(new Date(d.getFullYear(), d.getMonth() + offset, 1)).slice(0, 7);
  };
  const total = (m) => S.log.filter((x) => x.d.startsWith(m)).reduce((s, x) => s + x.a, 0);
  const zero = new Set(S.log.map((x) => x.d).filter((d) => S.log.every((x) => x.d !== d || !x.a)));
  const badges = [
    ['First log', S.log.length > 0],
    ['7-day streak', streak() >= 7],
    ['5 no-spend days', zero.size >= 5],
    ['First jar filled', S.jars.some((j) => j.goal && j.have >= j.goal)],
    ['First payday saved', S.cuts.some((c) => c.paid)],
  ];
  const recent = S.log
    .map((x, i) => [x, i])
    .slice(-8)
    .reverse();
  box.insertAdjacentHTML(
    'afterbegin',
    win(
      'recap.txt',
      line('This month', peso(total(month(0)))) + line('Last month', peso(total(month(-1)))),
    ) +
      win(
        'recent.txt',
        recent
          .map(
            ([x, i]) =>
              `<div class="row"><span>${x.d} · ${x.cat}${x.note ? ' · ' + esc(x.note) : ''}</span><b>${peso(x.a)}</b><button class="small" data-m2="del" data-i="${i}" aria-label="Delete entry">✕</button></div>`,
          )
          .join('') || 'No entries yet.',
      ) +
      win('badges.txt', badges.map(([name, done]) => line(name, done ? '🏅' : '🔒')).join('')) +
      win('backup_file.txt', '<button data-m2="file">Download backup file</button>'),
  );
};
function removeEntry(index) {
  const [gone] = S.log.splice(index, 1);
  const cut = S.cuts[gone.p];
  const sibling = S.log.find((x) => x.p === gone.p && x.j === gone.j);
  if (gone.first && sibling) sibling.first = true;
  cut.days[gone.j] = gone.first && !sibling ? '' : n(cut.days[gone.j]) - gone.a;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  const action = b?.dataset.m2;
  if (action === 'zero') {
    qa.value = 0;
    app.querySelector('[data-a=log]').click();
  }
  if (action === 'del') {
    if (!b.dataset.ok) {
      b.dataset.ok = 1;
      b.textContent = 'Sure?';
      return;
    }
    removeEntry(+b.dataset.i);
    save();
    render();
  }
  if (action === 'file') download('mochijar-backup.json', JSON.stringify(S));
});
render();

// Daily reminder through the phone's calendar, plus a nudge inside the app
const reminderRender = render;
render = () => {
  reminderRender();
  if (tab !== 'Home') return;
  const box = app.querySelector('.in');
  const logged = S.log.some((l) => l.d === iso(new Date()));
  box.insertAdjacentHTML(
    'afterbegin',
    (logged ? '' : '<p class="nudge" role="status">⏰ You haven’t logged today’s gastos yet.</p>') +
      win(
        'reminder.txt',
        `<label>Remind me daily at<input id="rt" type="time" value="${get('rt') || '20:00'}"></label><div class="grid"><button data-r="set">Set in Google Calendar</button><button data-r="remove">Remove reminder</button></div><p id="cs" role="status">Setting a new time replaces the old MochiJar reminder.</p><button data-r="ics">iPhone / other (calendar file)</button>`,
      ),
  );
  // keep the reminder card below the main cards
  const card = box.querySelector('#rt')?.closest('.win');
  if (card) box.append(card);
};
document.addEventListener('click', (e) => {
  const kind = e.target.closest('button')?.dataset.r;
  if (kind !== 'ics') return; // Google buttons are handled in calendar.js
  const time = rt.value || '20:00';
  put('rt', time);
  const start = iso(new Date()).replace(/-/g, '') + 'T' + time.replace(':', '') + '00';
  const title = 'MochiJar: log today’s gastos';
  const rule = 'RRULE:FREQ=DAILY';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:MochiJar',
    'BEGIN:VEVENT',
    'UID:daily-log@mochijar',
    `DTSTAMP:${start}Z`,
    `DTSTART:${start}`,
    'DURATION:PT5M',
    rule,
    `SUMMARY:${title}`,
    'BEGIN:VALARM',
    'TRIGGER:PT0M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${title}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  download('mochijar-reminder.ics', lines.join('\r\n'));
});
render();
