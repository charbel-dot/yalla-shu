export type Lang = 'en' | 'ar';
export type Text = Record<Lang, string>;
export type Craving = 'sweet' | 'salty' | 'spicy' | 'healthy' | 'anything';
export type Mood = 'comfort' | 'light' | 'treat' | 'date' | 'quick';
export type Service = 'dine-in' | 'takeaway' | 'delivery';
export type Diet = 'vegetarian' | 'vegan' | 'halal';

export interface Restaurant {
  id: string;
  name: Text;
  area: string;
  map: string;
  services: Service[];
  phone: string;
  whatsapp: string;
  hours: string;
  sample: boolean;
}

export interface Dish {
  id: string;
  restaurant: string;
  name: Text;
  description: Text;
  category: string;
  cravings: Exclude<Craving, 'anything'>[];
  moods: Mood[];
  price: number;
  serves: number;
  priceChecked: string;
  /** Only tags the restaurant confirmed. */
  diet: Diet[];
  photo: string;
  credit: { author: string; license: string; url: string };
}

export interface Filters {
  area: string;
  craving: Craving;
  mood: Mood | null;
  budget: number | null;
  service: Service | null;
  diet: Diet[];
}

export interface Swipe {
  id: string;
  liked: boolean;
}

export interface Session {
  id: string;
  filters: Filters;
  deck: string[];
  index: number;
  swipes: Swipe[];
  likes: string[];
  shown: string[];
  canUndo: boolean;
  pick: string | null;
  rejected: string[];
}
