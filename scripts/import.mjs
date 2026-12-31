import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { buildMenu } from './menu-csv.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const { errors, menu } = buildMenu({
  restaurantsCsv: read('data/restaurants.csv'),
  dishesCsv: read('data/dishes.csv'),
  areas: JSON.parse(read('data/areas.json')),
  hasPhoto: (name) => ['', '-s'].every((x) => existsSync(new URL(`public/photos/${name}${x}.webp`, root))),
});

if (errors.length) {
  console.error(`Nothing was published. Fix ${errors.length} problem(s):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
writeFileSync(new URL('src/menu.json', root), JSON.stringify(menu));
console.log(`Menu ready: ${Object.keys(menu.restaurants).length} restaurants, ${menu.dishes.length} dishes.`);
