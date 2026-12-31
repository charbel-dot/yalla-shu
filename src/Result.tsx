import type { Followup } from './Start';
import { useI18n } from './i18n';
import { Icon } from './icons';
import { areas, photo, restaurants } from './menu';
import { save } from './store';
import { flush, track } from './track';
import type { Dish, Session } from './types';

const CRAVING_KEY = { sweet: 'rSweet', salty: 'rSalty', spicy: 'rSpicy', healthy: 'rHealthy' } as const;

export function Result({ dish, session, onReject, onBack, onDetails, onToast }: {
  dish: Dish;
  session: Session;
  onReject: () => void;
  onBack: () => void;
  onDetails: (d: Dish) => void;
  onToast: (s: string) => void;
}) {
  const { t, text, money, list, hours } = useI18n();
  const r = restaurants[dish.restaurant];
  const f = session.filters;
  const matched = f.craving !== 'anything' && dish.cravings.includes(f.craving);

  // Every phrase here is something the data confirms.
  const facts = list([
    ...(matched ? [t(CRAVING_KEY[f.craving as keyof typeof CRAVING_KEY])] : []),
    ...f.diet.map((d) => t('rDiet', { diet: t(d).toLowerCase() })),
    ...(f.budget !== null ? [t('rBudget', { n: money(f.budget) })] : []),
    t('rArea', { area: text(areas[r.area]) }),
  ]);
  const reason = t('sahtein', { reason: t(matched ? 'itIs' : 'youLiked', { facts }) });

  const contact = (kind: string) => (e: MouseEvent) => {
    track('contact_tapped', session.id, { dish: dish.id, value: kind });
    flush();
    if (r.sample) {
      e.preventDefault();
      onToast(t('sampleTap'));
      return;
    }
    save('followup', { dish: dish.id, session: session.id, at: Date.now() } satisfies Followup);
  };

  return (
    <div class="result">
      <header class="bar">
        <button class="icon-btn" onClick={onBack} aria-label={t('backToTable')}><Icon name="back" flip /></button>
      </header>
      <div class="result-layout">
        <img class="result-photo" src={photo(dish, 'card')} alt={text(dish.name)} width="800" height="1000" />
        <div class="result-text">
          <div class="result-head">
            <h1>{text(dish.name)}</h1>
            <p class="price">{money(dish.price)}</p>
          </div>
          <p class="reason">{reason}</p>

          <section class="place" aria-labelledby="place-name">
            <div class="place-head">
              <span class="place-mark"><Icon name="store" /></span>
              <div>
                <p class="place-label">{t(r.sample ? 'fromSample' : 'from')}</p>
                <h2 id="place-name">{text(r.name)}</h2>
              </div>
            </div>
            <ul class="place-facts">
              <li><Icon name="pin" />{text(areas[r.area])}</li>
              {r.hours && <li><Icon name="clock" /><span>{t('hours')}{t('colon')}<bdi>{hours(r.hours)}</bdi></span></li>}
              <li><Icon name="bag" />{list(r.services.map((s) => t(s)))}</li>
            </ul>
            <div class="place-acts">
              <a class="place-act" href={r.map} target="_blank" rel="noopener" onClick={contact('directions')}><Icon name="pin" />{t('directions')}</a>
              {r.whatsapp && (
                <a class="place-act" target="_blank" rel="noopener" onClick={contact('whatsapp')}
                  href={`https://wa.me/${r.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(t('waText', { dish: text(dish.name) }))}`}>
                  <Icon name="chat" />{t('whatsapp')}
                </a>
              )}
              {r.phone && <a class="place-act" href={`tel:${r.phone.replace(/[^\d+]/g, '')}`} onClick={contact('call')}><Icon name="phone" />{t('call')}</a>}
            </div>
          </section>

          <div class="result-more">
            <button class="link" onClick={onReject}>{t('notThis')}</button>
            <button class="link" onClick={() => onDetails(dish)}>{t('details')}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
