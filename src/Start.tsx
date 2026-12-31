import { useMemo, useState } from 'preact/hooks';
import { useI18n } from './i18n';
import { Icon } from './icons';
import { areas, dishById, dishes, hasSamples, restaurants } from './menu';
import { matches } from './rank';
import { load, save } from './store';
import { track } from './track';
import type { Craving, Diet, Filters, Mood, Service } from './types';

const CRAVINGS: [Craving, string][] = [
  ['salty', 'manakish'], ['spicy', 'shakshouka'], ['sweet', 'knafeh'], ['healthy', 'tabbouleh'], ['anything', 'mezze'],
];
const MOODS: Mood[] = ['comfort', 'light', 'treat', 'date', 'quick'];
const BUDGETS = [8, 15, 25];
const SERVICES: Service[] = ['dine-in', 'takeaway', 'delivery'];
const DIETS: Diet[] = ['vegetarian', 'vegan', 'halal'];

export interface Followup { dish: string; session: string; at: number }

export function Start(props: {
  initial?: Filters;
  resume?: () => void;
  onStart: (f: Filters) => void;
  onLang: () => void;
  onInfo: (k: 'privacy' | 'credits') => void;
  onToast: (s: string) => void;
}) {
  const { t, text, money, count } = useI18n();
  const [f, setF] = useState<Filters>(() => {
    if (props.initial) return props.initial;
    const area = load('area', 'all');
    return { area: area in areas ? area : 'all', craving: 'anything', mood: null, budget: null, service: null, diet: [] };
  });
  const [followup, setFollowup] = useState(() => {
    const x = load<Followup | null>('followup', null);
    return x && Date.now() - x.at > 3_600_000 && dishById.has(x.dish) ? x : null;
  });
  const set = (patch: Partial<Filters>) => setF((prev) => ({ ...prev, ...patch }));
  const n = useMemo(() => dishes.filter((d) => matches(d, restaurants[d.restaurant], f, Date.now())).length, [f]);
  const active = [f.mood, f.budget, f.service].filter((x) => x !== null).length + f.diet.length;

  const answer = (yes: boolean) => {
    track('followup_answered', followup!.session, { dish: followup!.dish, value: yes ? 'yes' : 'no' });
    save('followup', null);
    setFollowup(null);
    props.onToast(t('thanks'));
  };

  return (
    <form
      class="start"
      onSubmit={(e) => {
        e.preventDefault();
        props.onStart(f);
      }}
    >
      <header class="bar">
        <span class="wordmark" translate={false}>{t('brand')}</span>
        <button type="button" class="text-btn" onClick={props.onLang} lang={t('switchLang') === 'English' ? 'en' : 'ar'}>{t('switchLang')}</button>
      </header>

      {followup && (
        <section class="followup">
          <p>{t('didYouGo', { dish: text(dishById.get(followup.dish)!.name) })}</p>
          <div>
            <button type="button" class="chip" onClick={() => answer(true)}>{t('yes')}</button>
            <button type="button" class="chip" onClick={() => answer(false)}>{t('no')}</button>
          </div>
        </section>
      )}

      <div class="start-intro">
        <h1>{t('title')}</h1>
        <p>{t('sub')}</p>
      </div>

      <fieldset class="plates">
        <legend>{t('craving')}</legend>
        {CRAVINGS.map(([id, img]) => (
          <label key={id} class={`plate-choice p-${id}`}>
            <input type="radio" name="craving" checked={f.craving === id} onChange={() => set({ craving: id })} />
            <span class="plate">
              <img src={`/photos/${img}-s.webp`} alt="" width="240" height="240" fetchpriority="high" />
              <span class="tick"><Icon name="check" /></span>
            </span>
            <span class="plate-label">{t(id)}</span>
          </label>
        ))}
      </fieldset>

      <Chips
        name="area" legend={t('where')} value={f.area} onChange={(area) => set({ area })}
        options={[['all', t('allAreas')], ...Object.entries(areas).map(([k, v]) => [k, text(v)] as [string, string])]}
      />

      <details class="more-filters" open={active > 0 || undefined}>
        <summary><Icon name="sliders" /> {t('filters')}{active > 0 && <b>{active}</b>}</summary>
        <Chips name="mood" legend={t('mood')} value={f.mood ?? ''} onChange={(v) => set({ mood: (v || null) as Mood | null })}
          options={[['', t('any')], ...MOODS.map((m) => [m, t(m)] as [string, string])]} />
        <Chips name="budget" legend={t('budget')} value={f.budget ? String(f.budget) : ''} onChange={(v) => set({ budget: v ? +v : null })}
          options={[['', t('any')], ...BUDGETS.map((b) => [String(b), t('upTo', { n: money(b) })] as [string, string])]} />
        <Chips name="service" legend={t('service')} value={f.service ?? ''} onChange={(v) => set({ service: (v || null) as Service | null })}
          options={[['', t('any')], ...SERVICES.map((s) => [s, t(s)] as [string, string])]} />
        <fieldset class="chips">
          <legend>{t('diet')}</legend>
          {DIETS.map((d) => (
            <label key={d} class="chip">
              <input type="checkbox" name="diet" checked={f.diet.includes(d)}
                onChange={(e) => {
                  const on = e.currentTarget.checked;
                  setF((prev) => ({ ...prev, diet: on ? [...prev.diet, d] : prev.diet.filter((x) => x !== d) }));
                }} />
              {t(d)}
            </label>
          ))}
          <p class="hint">{t('dietNote')}</p>
        </fieldset>
      </details>

      <footer class="fine">
        {hasSamples && <p>{t('sample')}</p>}
        <p>
          <button type="button" class="link" onClick={() => props.onInfo('privacy')}>{t('privacy')}</button>
          <button type="button" class="link" onClick={() => props.onInfo('credits')}>{t('credits')}</button>
        </p>
      </footer>

      <div class="cta">
        <p role="status">{count(n)}</p>
        <div class="cta-row">
          <button type="submit" class="btn btn-main">{t('go')}</button>
          {props.resume && <button type="button" class="btn btn-soft" onClick={props.resume}>{t('resume')}</button>}
        </div>
      </div>
    </form>
  );
}

function Chips(p: { name: string; legend: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <fieldset class="chips">
      <legend>{p.legend}</legend>
      {p.options.map(([v, label]) => (
        <label key={v} class="chip">
          <input type="radio" name={p.name} checked={p.value === v} onChange={() => p.onChange(v)} />
          {label}
        </label>
      ))}
    </fieldset>
  );
}
