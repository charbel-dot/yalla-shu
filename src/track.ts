import { load, save } from './store';
import type { Filters, Lang } from './types';

let anon = load('anon', '');
if (!anon) {
  anon = crypto.randomUUID();
  save('anon', anon);
}

type Event = { type: string; session: string; lang: Lang; dish?: string; filters?: Filters; value?: string; at: number };
let queue: Event[] = [];
let timer = 0;

export function flush() {
  clearTimeout(timer);
  timer = 0;
  if (!queue.length) return;
  const body = JSON.stringify({ anon, events: queue.splice(0, 50) });
  // Usage data must never get in the user's way, so a lost batch is acceptable.
  if (!navigator.sendBeacon?.('/api/events', body)) {
    fetch('/api/events', { method: 'POST', body, keepalive: true }).catch(() => {});
  }
}

export function track(type: string, session: string, extra: Partial<Event> = {}) {
  queue.push({ type, session, lang: document.documentElement.lang as Lang, at: Date.now(), ...extra });
  if (queue.length >= 40) flush();
  else timer ||= window.setTimeout(flush, 15_000);
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flush();
});

export async function report(dish: string, reason: string, note: string) {
  const res = await fetch('/api/report', { method: 'POST', body: JSON.stringify({ dish, reason, note }) });
  if (!res.ok) throw new Error(`report failed: ${res.status}`);
}
