import data from './menu.json';
import type { Dish, Restaurant, Text } from './types';

const menu = data as unknown as { areas: Record<string, Text>; restaurants: Record<string, Restaurant>; dishes: Dish[] };

export const { areas, restaurants, dishes } = menu;
export const dishById = new Map(dishes.map((d) => [d.id, d]));
export const hasSamples = Object.values(restaurants).some((r) => r.sample);
export const photo = (d: Dish, size: 'card' | 'plate') => `/photos/${d.photo}${size === 'plate' ? '-s' : ''}.webp`;
