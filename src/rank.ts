import type { Dish, Filters, Restaurant, Swipe } from './types';

export const DECK_SIZE = 12;
const MAX_PER_RESTAURANT = 2;
const PRICE_MAX_AGE_DAYS = 60;
const SEEN_DAYS = 7;
const DAY = 86_400_000;

export type Rng = () => number;
type Restaurants = Record<string, Restaurant>;

export const perPerson = (d: Dish) => d.price / d.serves;

/** Hard limits. Nothing here is ever traded off against a score. */
export function matches(d: Dish, r: Restaurant | undefined, f: Filters, now: number): boolean {
  if (!r || (f.area !== 'all' && r.area !== f.area)) return false;
  if (f.budget !== null && perPerson(d) > f.budget) return false;
  if (f.service && !r.services.includes(f.service)) return false;
  if (!f.diet.every((tag) => d.diet.includes(tag))) return false;
  // Sample menus are not real prices, so they do not go stale.
  return r.sample || now - Date.parse(d.priceChecked) <= PRICE_MAX_AGE_DAYS * DAY;
}

export function score(d: Dish, f: Filters, swipes: Swipe[], categoryOf: (id: string) => string): number {
  const craving = f.craving === 'anything' || d.cravings.includes(f.craving) ? 50 : 0;
  const mood = !f.mood || d.moods.includes(f.mood) ? 20 : 0;
  const same = swipes.filter((s) => categoryOf(s.id) === d.category);
  const taste = same.length ? (30 * same.filter((s) => s.liked).length) / same.length : 15;
  return craving + mood + taste;
}

const categoryLookup = (dishes: Dish[]) => {
  const map = new Map(dishes.map((d) => [d.id, d.category]));
  return (id: string) => map.get(id) ?? '';
};

export function buildDeck(input: {
  dishes: Dish[];
  restaurants: Restaurants;
  filters: Filters;
  swipes?: Swipe[];
  shown?: string[];
  seen?: Record<string, number>;
  now?: number;
  rng?: Rng;
}): string[] {
  const { dishes, restaurants, filters, swipes = [], shown = [], seen = {}, now = Date.now(), rng = Math.random } = input;
  const categoryOf = categoryLookup(dishes);
  const ranked = dishes
    .filter((d) => !shown.includes(d.id) && matches(d, restaurants[d.restaurant], filters, now))
    .map((d) => ({
      d,
      recent: now - (seen[d.id] ?? 0) < SEEN_DAYS * DAY ? 1 : 0,
      score: score(d, filters, swipes, categoryOf),
      tie: rng(),
    }))
    .sort((a, b) => a.recent - b.recent || b.score - a.score || a.tie - b.tie);

  const perRestaurant: Record<string, number> = {};
  const picked: Dish[] = [];
  for (const { d } of ranked) {
    if (picked.length === DECK_SIZE) break;
    const n = perRestaurant[d.restaurant] ?? 0;
    if (n >= MAX_PER_RESTAURANT) continue;
    perRestaurant[d.restaurant] = n + 1;
    picked.push(d);
  }

  const deck: Dish[] = [];
  while (picked.length) {
    const last = deck.at(-1)?.category;
    const next = picked.findIndex((d) => d.category !== last);
    deck.push(...picked.splice(Math.max(next, 0), 1));
  }
  return deck.map((d) => d.id);
}

/** Best liked dish: score, then freshest price check, then chance. */
export function pickOne(liked: Dish[], all: Dish[], f: Filters, swipes: Swipe[], rng: Rng = Math.random): Dish | undefined {
  const categoryOf = categoryLookup(all);
  return liked
    .map((d) => ({ d, score: score(d, f, swipes, categoryOf), tie: rng() }))
    .sort((a, b) => b.score - a.score || Date.parse(b.d.priceChecked) - Date.parse(a.d.priceChecked) || a.tie - b.tie)[0]?.d;
}
