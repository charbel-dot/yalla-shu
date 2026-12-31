// Turns the two spreadsheet tabs into menu data. Any bad row stops everything.
const SETS = {
  cravings: ['sweet', 'salty', 'spicy', 'healthy'],
  moods: ['comfort', 'light', 'treat', 'date', 'quick'],
  services: ['dine-in', 'takeaway', 'delivery'],
  diet: ['vegetarian', 'vegan', 'halal'],
};

/** RFC 4180 CSV: quoted commas, quotes and line breaks. */
export function parseCsv(input) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const s = input.replace(/^\uFEFF/, '');
  const endRow = () => {
    row.push(cell);
    if (row.some((c) => c.trim())) rows.push(row);
    row = [];
    cell = '';
  };
  let line = 1;
  let rowLine = 1;
  const lines = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\n') line++;
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') cell += s[++i];
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n') {
      const before = rows.length;
      endRow();
      if (rows.length > before) lines.push(rowLine);
      rowLine = line;
    } else if (c !== '\r') cell += c;
  }
  const before = rows.length;
  endRow();
  if (rows.length > before) lines.push(rowLine);
  const [head = [], ...body] = rows;
  return body.map((r, i) => ({ line: lines[i + 1], ...Object.fromEntries(head.map((h, j) => [h.trim(), (r[j] ?? '').trim()])) }));
}

const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
const isUrl = (v) => /^https:\/\/\S+$/.test(v);
const split = (v) => (v ? v.split(';').map((x) => x.trim()).filter(Boolean) : []);

export function buildMenu({ restaurantsCsv, dishesCsv, areas, hasPhoto = () => true }) {
  const errors = [];
  const check = (file, row) => {
    const fail = (msg) => errors.push(`${file} row ${row.line} (${row.id || 'no id'}): ${msg}`);
    return {
      fail,
      need: (...keys) => keys.forEach((k) => row[k] || fail(`${k} is empty`)),
      flag: (k) => (['yes', 'no'].includes(row[k]) ? row[k] === 'yes' : (fail(`${k} must be yes or no`), false)),
      date: (k) => row[k] && !isDate(row[k]) && fail(`${k} must look like 2027-01-31`),
      set: (k) => {
        const xs = split(row[k]);
        xs.filter((x) => !SETS[k].includes(x)).forEach((x) => fail(`${k} has unknown value "${x}"`));
        return xs;
      },
    };
  };

  const restaurants = {};
  const restaurantIds = new Set();
  for (const r of parseCsv(restaurantsCsv)) {
    const c = check('restaurants.csv', r);
    c.need('id', 'name_en', 'name_ar', 'area', 'map_url', 'services', 'permission_by', 'permission_date', 'permission_for');
    c.date('permission_date');
    c.date('hours_checked');
    if (restaurantIds.has(r.id)) c.fail('id is used twice');
    restaurantIds.add(r.id);
    if (r.area && !(r.area in areas)) c.fail(`unknown area "${r.area}"`);
    if (r.map_url && !isUrl(r.map_url)) c.fail('map_url must start with https://');
    if (!r.phone && !r.whatsapp) c.fail('needs a phone or whatsapp number');
    for (const k of ['phone', 'whatsapp']) if (r[k] && !/^\+[\d ]{8,18}$/.test(r[k])) c.fail(`${k} must look like +961 1 234 567`);
    if (r.hours && !r.hours_checked) c.fail('hours need an hours_checked date');
    const services = c.set('services');
    const sample = c.flag('sample');
    if (c.flag('active')) {
      restaurants[r.id] = {
        id: r.id, name: { en: r.name_en, ar: r.name_ar }, area: r.area, map: r.map_url, services,
        phone: r.phone, whatsapp: r.whatsapp, hours: r.hours, sample,
      };
    }
  }

  const dishes = [];
  const dishIds = new Set();
  for (const d of parseCsv(dishesCsv)) {
    const c = check('dishes.csv', d);
    c.need('id', 'restaurant_id', 'name_en', 'name_ar', 'description_en', 'description_ar', 'category', 'cravings', 'price_usd', 'price_checked', 'photo', 'photo_author', 'photo_license', 'photo_source', 'photo_permission');
    c.date('price_checked');
    c.date('diet_confirmed_on');
    if (dishIds.has(d.id)) c.fail('id is used twice');
    dishIds.add(d.id);
    if (d.restaurant_id && !restaurantIds.has(d.restaurant_id)) c.fail(`unknown restaurant "${d.restaurant_id}"`);
    const price = Number(d.price_usd);
    if (d.price_usd && !(price > 0)) c.fail('price_usd must be a number above 0');
    const serves = Number(d.serves || 1);
    if (!Number.isInteger(serves) || serves < 1) c.fail('serves must be a whole number, 1 or more');
    if (d.photo && !/^[\w-]+$/.test(d.photo)) c.fail('photo must be a file name without its extension');
    else if (d.photo && !hasPhoto(d.photo)) c.fail(`photo files for "${d.photo}" are missing`);
    if (d.photo_source && !isUrl(d.photo_source)) c.fail('photo_source must start with https://');
    const cravings = c.set('cravings');
    const moods = c.set('moods');
    const diet = c.set('diet');
    if (diet.length && !(d.diet_confirmed_by && d.diet_confirmed_on)) c.fail('dietary tags need diet_confirmed_by and diet_confirmed_on');
    if (diet.includes('vegan') && !diet.includes('vegetarian')) c.fail('a vegan dish must also be tagged vegetarian');
    if (c.flag('active') && restaurants[d.restaurant_id]) {
      dishes.push({
        id: d.id, restaurant: d.restaurant_id, name: { en: d.name_en, ar: d.name_ar },
        description: { en: d.description_en, ar: d.description_ar }, category: d.category, cravings, moods, price, serves,
        priceChecked: d.price_checked, diet, photo: d.photo,
        credit: { author: d.photo_author, license: d.photo_license, url: d.photo_source },
      });
    }
  }
  // Permission records stay out of the published file.
  return { errors, menu: { areas, restaurants, dishes } };
}
