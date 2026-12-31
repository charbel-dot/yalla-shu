import type { Craving, Dish } from './types';

export const moodOf = (d: Dish | undefined): Craving => d?.cravings[0] ?? 'anything';

let timer = 0;
/** Fills the screen with one food colour; soft is the paler version for screens with many controls. */
export function setMood(mood: Craving, soft: boolean) {
  document.body.dataset.mood = mood;
  document.body.classList.toggle('soft', soft);
  clearTimeout(timer);
  // The phone's status bar follows once the colour has settled.
  timer = window.setTimeout(() => {
    const color = getComputedStyle(document.body).backgroundColor;
    document.querySelectorAll('meta[name=theme-color]').forEach((m) => m.setAttribute('content', color));
  }, 550);
}
