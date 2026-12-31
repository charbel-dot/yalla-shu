import { dishById } from './menu';
import type { Session } from './types';

/** Storage can be blocked or full; the app must still work without it. */
function read<T>(area: () => Storage, key: string, fallback: T): T {
  try {
    const raw = area().getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}
function write(area: () => Storage, key: string, value: unknown) {
  try {
    area().setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}
const local = () => localStorage;
const tab = () => sessionStorage;

export const load = <T>(key: string, fallback: T) => read(local, key, fallback);
export const save = (key: string, value: unknown) => write(local, key, value);
/** A saved session can name dishes that a newer menu has dropped; start fresh instead of breaking. */
export const loadSession = () => {
  const s = read<Session | null>(tab, 'session', null);
  return s && [...s.deck, ...s.likes, ...s.swipes.map((x) => x.id)].every((id) => dishById.has(id)) ? s : null;
};
export const saveSession = (s: Session | null) => write(tab, 'session', s);
