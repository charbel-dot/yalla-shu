import { expect, it } from 'vitest';
// @ts-expect-error plain JavaScript module
import { buildMenu, parseCsv } from '../scripts/menu-csv.mjs';

const R = 'id,active,sample,name_en,name_ar,area,map_url,services,phone,whatsapp,hours,hours_checked,permission_by,permission_date,permission_for\n';
const r = 'r,yes,no,"Bread, Etc",خبز,a,https://m.co,dine-in,+961 1 234 567,,,,Sam,2027-01-01,menu\n';
const D = 'id,active,restaurant_id,name_en,name_ar,description_en,description_ar,category,cravings,moods,price_usd,price_checked,serves,diet,diet_confirmed_by,diet_confirmed_on,photo,photo_author,photo_license,photo_source,photo_permission\n';
const d = (id: string, price = '5', diet = '') => `${id},yes,r,N,ن,D,و,pizza,salty,,${price},2027-01-01,1,${diet},,,p,A,L,https://p.co,ok\n`;
const run = (dishes: string) => buildMenu({ restaurantsCsv: R + r, dishesCsv: D + dishes, areas: { a: {} } });

it('reads quoted commas, quotes and line breaks', () => {
  expect(parseCsv('a,b\n"x, ""y""","1\n2"\n')).toEqual([{ line: 2, a: 'x, "y"', b: '1\n2' }]);
});
it('accepts good rows and keeps permission records private', () => {
  const { errors, menu } = run(d('one'));
  expect(errors).toEqual([]);
  expect(menu.restaurants.r.name.en).toBe('Bread, Etc');
  expect(JSON.stringify(menu)).not.toContain('Sam');
});
it('names the bad row', () => {
  expect(run(d('one') + d('two', 'free')).errors).toEqual(['dishes.csv row 3 (two): price_usd must be a number above 0']);
});
it('rejects unconfirmed dietary tags', () => {
  expect(run(d('one', '5', 'halal')).errors[0]).toContain('diet_confirmed_by');
});
