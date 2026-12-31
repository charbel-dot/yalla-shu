import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import { load } from './store';
import type { Lang, Text } from './types';

const en = {
  brand: 'Yalla Shu', comma: ', ',
  title: 'What do you feel like eating?',
  sub: 'Swipe through a few dishes and choose one.',
  craving: 'I’m craving',
  sweet: 'Sweet', salty: 'Salty', spicy: 'Spicy', healthy: 'Healthy', anything: 'Anything',
  where: 'Area', allAreas: 'All areas',
  filters: 'More filters', any: 'Any',
  mood: 'Mood', comfort: 'Comfort', light: 'Light', treat: 'Treat', date: 'Date night', quick: 'Quick bite',
  budget: 'Budget per person', upTo: 'Up to {n}',
  service: 'Dine in or delivery', 'dine-in': 'Dine in', takeaway: 'Takeaway', delivery: 'Delivery',
  diet: 'Dietary needs', vegetarian: 'Vegetarian', vegan: 'Vegan', halal: 'Halal',
  dietNote: 'Shows only dishes the restaurant has confirmed.',
  go: 'Show dishes', resume: 'Continue',
  count_zero: 'No dishes match. Try a wider area, budget or diet.',
  count_one: '1 dish matches', count_other: '{n} dishes match', count_two: '2 dishes match', count_few: '{n} dishes match', count_many: '{n} dishes match',
  sample: 'Preview: restaurants, menus and prices are samples.',
  privacy: 'Privacy', credits: 'Photo credits', switchLang: 'العربية',
  back: 'Back', close: 'Close',
  progress: '{n} of {total}',
  pass: 'Pass', like: 'Yalla!', details: 'Details', undo: 'Undo',
  passStamp: 'Nah', likeStamp: 'Yalla!',
  tableHint: 'Dishes you like appear here',
  seeLikes: 'See my shortlist',
  serves: 'Serves {n}', each: '{price} each',
  liked: '{dish} added to your shortlist', passed: 'Passed on {dish}', undone: '{dish} is back',
  deckDone: 'That’s the whole deck', deckNoLikes: 'Nothing on your shortlist yet. Want to see more?', deckLikes: 'Your shortlist is ready.',
  more: 'Show more dishes', startOver: 'Start over',
  noMore: 'You’ve seen everything that matches. Change your filters to see more.', changeFilters: 'Change filters',
  tableTitle: 'Your shortlist', tableEmpty: 'Your shortlist is empty',
  pick: 'Pick one for me', picking: 'Picking a dish…', remove: 'Remove {dish}', chooseDish: 'Choose {dish} from {place}, {price}', skip: 'Skip',
  sahtein: 'Sahtein! {reason}', itIs: 'It’s {facts}.', youLiked: 'You liked it, and it’s {facts}.',
  rSweet: 'sweet', rSalty: 'salty', rSpicy: 'spicy', rHealthy: 'healthy',
  rDiet: 'confirmed {diet}', rBudget: 'within your {n} budget', rArea: 'in {area}',
  from: 'Your restaurant', fromSample: 'Your restaurant (sample)', colon: ': ',
  seeLikesN: 'See my shortlist ({n})', tableHow: 'Tap a dish to choose it, or let us pick.',
  oops: 'Something went wrong', reload: 'Reload',
  directions: 'Directions', call: 'Call', whatsapp: 'WhatsApp', notThis: 'Not this one', backToTable: 'Back to my shortlist',
  sampleTap: 'This is a sample restaurant, so there’s nobody to contact yet.',
  waText: 'Hi! I’d like to ask about the {dish}.',
  hours: 'Listed hours', priceChecked: 'Price checked', samplePrice: 'Sample price', offers: 'Offers',
  allergy: 'Ask the restaurant about ingredients and allergies before ordering.',
  mistake: 'Report a mistake', mPrice: 'Wrong price', mPhoto: 'Wrong photo', mGone: 'No longer served', mOther: 'Something else',
  mNote: 'Anything to add? (optional)', mNoteEx: 'e.g. It’s $9 now…', send: 'Send report', sending: 'Sending…', sent: 'Thanks. We’ll check it.', sendFail: 'The report didn’t send. Check your connection and try again.',
  photoFail: 'Photo didn’t load', retry: 'Try again',
  didYouGo: 'Did you go for the {dish}?', yes: 'Yes', no: 'Not this time', thanks: 'Thanks for telling us.',
  privacyBody: 'We save a random ID in this browser and record which dishes you swipe, choose or tap, so we can improve the app. We don’t ask for your name, number or location. Usage data is deleted after 12 months. Clearing your browser data removes the ID.',
  creditsBody: 'Photos show the type of dish, not a restaurant’s own plate. Each was cropped and resized.',
  how: 'Use the arrow keys: left to pass, right to like, up for details.',
};
type Key = keyof typeof en;

const ar: Record<Key, string> = {
  brand: 'يلا شو', comma: '، ',
  title: 'شو جاي عبالك تاكل؟',
  sub: 'اسحب كم صحن واختار واحد.',
  craving: 'جاي عبالي',
  sweet: 'حلو', salty: 'مالح', spicy: 'حرّ', healthy: 'صحّي', anything: 'أي شي',
  where: 'المنطقة', allAreas: 'كل المناطق',
  filters: 'خيارات أكتر', any: 'أي شي',
  mood: 'المزاج', comfort: 'أكل بيت', light: 'خفيف', treat: 'دلال', date: 'سهرة لتنين', quick: 'لقمة عالسريع',
  budget: 'الميزانية للشخص', upTo: 'لحد {n}',
  service: 'بالمطعم أو توصيل', 'dine-in': 'بالمطعم', takeaway: 'تيك أواي', delivery: 'توصيل',
  diet: 'نظام الأكل', vegetarian: 'نباتي', vegan: 'نباتي صرف', halal: 'حلال',
  dietNote: 'منعرض بس الصحون يلي المطعم أكّدها.',
  go: 'فرجيني الصحون', resume: 'كمّل',
  count_zero: 'ما في صحون مناسبة. جرّب منطقة أو ميزانية أو نظام أوسع.',
  count_one: 'صحن واحد مناسب', count_two: 'صحنين مناسبين', count_few: '{n} صحون مناسبة', count_many: '{n} صحن مناسب', count_other: '{n} صحن مناسب',
  sample: 'نسخة تجريبية: المطاعم والأسعار مش حقيقية.',
  privacy: 'الخصوصية', credits: 'مصادر الصور', switchLang: 'English',
  back: 'رجوع', close: 'إغلاق',
  progress: '{n} من {total}',
  pass: 'لأ', like: 'يلا!', details: 'التفاصيل', undo: 'تراجع',
  passStamp: 'لأ', likeStamp: 'يلا!',
  tableHint: 'الصحون يلي بتعجبك بتطلع هون',
  seeLikes: 'شوف لائحتي',
  serves: 'بيكفّي {n}', each: '{price} للشخص',
  liked: '{dish} انضاف عاللائحة', passed: 'مرّقت {dish}', undone: 'رجع {dish}',
  deckDone: 'خلصوا الصحون', deckNoLikes: 'اللائحة بعدها فاضية. بدك تشوف كمان؟', deckLikes: 'لائحتك جاهزة.',
  more: 'فرجيني كمان', startOver: 'من الأول',
  noMore: 'شفت كل الصحون المناسبة. غيّر الخيارات لتشوف أكتر.', changeFilters: 'غيّر الخيارات',
  tableTitle: 'لائحتك', tableEmpty: 'لائحتك فاضية',
  pick: 'اختار عنّي', picking: 'عم نختار صحن…', remove: 'شيل {dish}', chooseDish: 'اختار {dish} من {place}، {price}', skip: 'تخطّي',
  sahtein: 'صحتين! {reason}', itIs: 'هالصحن {facts}.', youLiked: 'عجبك، وهوّي {facts}.',
  rSweet: 'حلو', rSalty: 'مالح', rSpicy: 'حرّ', rHealthy: 'صحّي',
  rDiet: '{diet} مؤكّد', rBudget: 'ضمن ميزانيتك ({n})', rArea: 'بـ{area}',
  from: 'المطعم', fromSample: 'المطعم (تجريبي)', colon: ': ',
  seeLikesN: 'شوف لائحتي ({n})', tableHow: 'اكبس على صحن لتختاره، أو خلّينا نختار عنك.',
  oops: 'صار في مشكلة', reload: 'حمّل من جديد',
  directions: 'الطريق', call: 'اتصال', whatsapp: 'واتساب', notThis: 'مش هيدا', backToTable: 'ارجع عاللائحة',
  sampleTap: 'هيدا مطعم تجريبي، بعد ما في حدا نتواصل معه.',
  waText: 'مرحبا! بدّي إسأل عن {dish}.',
  hours: 'الدوام المعلن', priceChecked: 'تاريخ التأكد من السعر', samplePrice: 'سعر تجريبي', offers: 'متوفر',
  allergy: 'اسأل المطعم عن المكوّنات والحساسية قبل ما تطلب.',
  mistake: 'بلّغ عن غلط', mPrice: 'السعر غلط', mPhoto: 'الصورة غلط', mGone: 'ما بقى موجود', mOther: 'شي تاني',
  mNote: 'بتحب تضيف شي؟ (اختياري)', mNoteEx: 'مثلاً: صار سعره 9 دولار…', send: 'ابعت', sending: 'عم نبعت…', sent: 'شكراً، رح نتأكد.', sendFail: 'ما انبعت البلاغ. تأكد من الإنترنت وجرّب مرة تانية.',
  photoFail: 'الصورة ما طلعت', retry: 'جرّب مرة تانية',
  didYouGo: 'رحت أكلت {dish}؟', yes: 'إيه', no: 'مش هالمرة', thanks: 'شكراً إنك خبرتنا.',
  privacyBody: 'منحفظ رقم عشوائي بهالمتصفح ومنسجّل الصحون يلي بتسحبها أو بتختارها لنحسّن التطبيق. ما منطلب اسمك ولا رقمك ولا موقعك. منمحي البيانات بعد 12 شهر. إذا محيت بيانات المتصفح بينمحى الرقم.',
  creditsBody: 'الصور بتفرجي نوع الأكل، مش صحن المطعم نفسه. كل الصور انقصّت وتصغّرت.',
  how: 'فيك تستعمل الأسهم: شمال لأ، يمين يلا، فوق للتفاصيل.',
};

const dict = { en, ar };
export type T = (key: Key, vars?: Record<string, string | number>) => string;

export function makeI18n(lang: Lang) {
  // Latin digits in both languages, as on most Lebanese menus.
  const locale = lang === 'ar' ? 'ar-LB-u-nu-latn' : 'en-US';
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', trailingZeroDisplay: 'stripIfInteger' } as Intl.NumberFormatOptions);
  const list = new Intl.ListFormat(locale, { type: 'conjunction' });
  const plural = new Intl.PluralRules(locale);
  const day = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const t: T = (key, vars = {}) => dict[lang][key].replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
  return {
    lang,
    t,
    text: (x: Text) => x[lang],
    money: (n: number) => money.format(n),
    list: (xs: string[]) => list.format(xs),
    // Owners type hours in English ("12:00 to 23:00"); only the word between two times changes.
    hours: (s: string) => (lang === 'ar' ? s.replace(/(\d) to (?=\d)/g, '$1 إلى ') : s),
    date: (iso: string) => day.format(new Date(iso)),
    count: (n: number) => t(n === 0 ? 'count_zero' : (`count_${plural.select(n)}` as Key), { n }),
  };
}

export type I18n = ReturnType<typeof makeI18n>;
export const I18nContext = createContext<I18n>(makeI18n('en'));
export const useI18n = () => useContext(I18nContext);
export const initialLang = (): Lang => load<Lang | null>('lang', null) ?? (navigator.languages?.[0]?.startsWith('ar') ? 'ar' : 'en');
