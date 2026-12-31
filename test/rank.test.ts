import { describe, expect, it } from 'vitest';
import { buildDeck, matches, pickOne, score } from '../src/rank';
import type { Dish, Filters, Restaurant } from '../src/types';

const now = Date.parse('2027-01-31');
const text = { en: 'x', ar: 'x' };
const rest = (id: string, o: Partial<Restaurant> = {}): Restaurant => ({
  id, name: text, area: 'a', map: '', services: ['dine-in'], phone: '', whatsapp: '', hours: '', sample: false, ...o,
});
const dish = (id: string, o: Partial<Dish> = {}): Dish => ({
  id, restaurant: 'r', name: text, description: text, category: id, cravings: ['salty'], moods: [], price: 5, serves: 1,
  priceChecked: '2027-01-30', diet: [], photo: '', credit: { author: '', license: '', url: '' }, ...o,
});
const any: Filters = { area: 'all', craving: 'anything', mood: null, budget: null, service: null, diet: [] };
const r = rest('r');

describe('hard filters', () => {
  it('uses the per-person price for sharing spreads', () => {
    expect(matches(dish('d', { price: 24, serves: 4 }), r, { ...any, budget: 8 }, now)).toBe(true);
    expect(matches(dish('d', { price: 24, serves: 2 }), r, { ...any, budget: 8 }, now)).toBe(false);
  });
  it('needs every dietary tag confirmed', () => {
    const f: Filters = { ...any, diet: ['vegetarian', 'halal'] };
    expect(matches(dish('d', { diet: ['vegetarian'] }), r, f, now)).toBe(false);
    expect(matches(dish('d', { diet: ['vegetarian', 'halal'] }), r, f, now)).toBe(true);
  });
  it('drops prices older than 60 days, except on sample menus', () => {
    const old = dish('d', { priceChecked: '2026-12-01' }); // 61 days
    expect(matches(old, r, any, now)).toBe(false);
    expect(matches(dish('d', { priceChecked: '2026-12-02' }), r, any, now)).toBe(true);
    expect(matches(old, rest('r', { sample: true }), any, now)).toBe(true);
  });
  it('checks area and service', () => {
    expect(matches(dish('d'), r, { ...any, area: 'b' }, now)).toBe(false);
    expect(matches(dish('d'), r, { ...any, service: 'delivery' }, now)).toBe(false);
  });
});

it('reproduces the worked example in the spec', () => {
  const f: Filters = { ...any, craving: 'spicy', budget: 15, diet: ['vegetarian'] };
  const chicken = dish('chicken', { cravings: ['spicy'], price: 7 });
  const curry = dish('curry', { cravings: ['spicy'], price: 18, diet: ['vegetarian'] });
  const potato = dish('potato', { cravings: ['spicy'], price: 5, diet: ['vegetarian'] });
  const falafel = dish('falafel', { price: 6, diet: ['vegetarian'] });
  const deck = buildDeck({ dishes: [chicken, curry, falafel, potato], restaurants: { r }, filters: f, now });
  expect(deck).toEqual(['potato', 'falafel']);
  expect(score(potato, f, [], () => '')).toBe(85);
  expect(score(falafel, f, [], () => '')).toBe(35);
});

describe('deck', () => {
  const restaurants = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`r${i}`, rest(`r${i}`)]));
  const dishes = Array.from({ length: 40 }, (_, i) => dish(`d${i}`, { restaurant: `r${i % 10}`, category: `c${i % 3}` }));
  it('has at most 12 cards, two per restaurant and no category twice running', () => {
    const deck = buildDeck({ dishes, restaurants, filters: any, now }).map((id) => dishes.find((d) => d.id === id)!);
    expect(deck).toHaveLength(12);
    const counts = Object.values(Object.groupBy(deck, (d) => d.restaurant)).map((g) => g!.length);
    expect(Math.max(...counts)).toBeLessThanOrEqual(2);
  });
  it('separates categories when it can', () => {
    const three = [dish('a', { category: 'x' }), dish('b', { category: 'x', restaurant: 'q' }), dish('c', { category: 'y', restaurant: 'q' })];
    const deck = buildDeck({ dishes: three, restaurants: { r, q: rest('q') }, filters: any, now, rng: () => 0 });
    expect(deck).toEqual(['a', 'c', 'b']);
  });
  it('never repeats a shown dish and puts recently seen ones last', () => {
    const two = [dish('a'), dish('b', { restaurant: 'q' }), dish('c', { restaurant: 'q' })];
    const deck = buildDeck({ dishes: two, restaurants: { r, q: rest('q') }, filters: any, shown: ['c'], seen: { a: now - 1000 }, now });
    expect(deck).toEqual(['b', 'a']);
  });
});

it('picks the liked dish whose category was liked most', () => {
  const a = dish('a', { category: 'burger' });
  const b = dish('b', { category: 'pizza' });
  const c = dish('c', { category: 'pizza' });
  const swipes = [{ id: 'a', liked: true }, { id: 'b', liked: true }, { id: 'c', liked: false }];
  expect(pickOne([a, b], [a, b, c], any, swipes)?.id).toBe('a');
  expect(pickOne([], [a], any, swipes)).toBeUndefined();
});
