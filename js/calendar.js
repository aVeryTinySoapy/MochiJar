// Creates, replaces and removes the daily reminder in Google Calendar
import { getApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  reauthenticateWithPopup,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';

const API = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
const TITLE = 'MochiJar: log today’s gastos';
let token = '';

async function connect() {
  const user = getAuth(getApp()).currentUser;
  if (!user) throw new Error('Sign in with Google under Settings first.');
  const provider = new GoogleAuthProvider();
  provider.addScope('https://www.googleapis.com/auth/calendar.events');
  const result = await reauthenticateWithPopup(user, provider);
  token = GoogleAuthProvider.credentialFromResult(result).accessToken;
}

async function call(url, method = 'GET', body) {
  const res = await fetch(url, {
    method,
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (res.status === 204 || (method === 'DELETE' && res.status === 410)) return {};
  const data = await res.json();
  if (!res.ok) {
    if (res.status === 401) token = '';
    throw new Error(data.error?.message || 'Calendar error ' + res.status);
  }
  return data;
}

// Only events with MochiJar's exact reminder title are ever touched
async function findReminders() {
  const found = [];
  let page = '';
  do {
    const query = new URLSearchParams({
      q: 'MochiJar',
      maxResults: 250,
      ...(page && { pageToken: page }),
    });
    const data = await call(`${API}?${query}`);
    found.push(...(data.items || []).filter((e) => e.summary?.startsWith(TITLE)));
    page = data.nextPageToken;
  } while (page);
  return found;
}

function newEvent(time) {
  const [hour, minute] = time.split(':').map(Number);
  const start = new Date();
  start.setHours(hour, minute, 0, 0);
  const end = new Date(start.getTime() + 10 * 60000);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return {
    summary: TITLE,
    description: 'Feed Mochi: ' + location.origin,
    start: { dateTime: start.toISOString(), timeZone },
    end: { dateTime: end.toISOString(), timeZone },
    recurrence: ['RRULE:FREQ=DAILY'],
    reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 0 }] },
  };
}

document.addEventListener('click', async (e) => {
  const kind = e.target.closest('button')?.dataset.r;
  if (kind !== 'set' && kind !== 'remove') return;
  const time = document.getElementById('rt').value || '20:00';
  const say = (text) => {
    const el = document.getElementById('cs');
    if (el) el.textContent = text;
  };
  try {
    // The popup must open straight from the tap
    if (!token) {
      await connect();
    }
    say('Working…');
    const old = await findReminders();
    // Add the new one first, so a failure never leaves you without a reminder
    if (kind === 'set') {
      await call(API, 'POST', newEvent(time));
      localStorage.setItem(KEY + 'rt', time);
    }
    for (const event of old) await call(`${API}/${event.id}`, 'DELETE');
    say(
      kind === 'set'
        ? `Reminder set for ${time}. Removed ${old.length} old one(s).`
        : `Removed ${old.length} reminder(s).`,
    );
  } catch (error) {
    say('That didn’t work: ' + (error.code || error.message));
  }
});
