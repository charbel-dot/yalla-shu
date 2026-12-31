import { useEffect, useRef, useState } from 'preact/hooks';
import { Photo } from './Deck';
import { useI18n } from './i18n';
import { Icon } from './icons';
import { areas, dishes, restaurants } from './menu';
import { perPerson } from './rank';
import { report, track } from './track';
import type { Dish } from './types';

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: preact.ComponentChildren }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  // Leaves the way it came: slides down, then closes.
  const close = () => {
    if (ref.current!.classList.contains('closing')) return;
    ref.current!.classList.add('closing');
    setTimeout(() => ref.current?.close(), 220);
  };
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} class="sheet" aria-labelledby="sheet-title" onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => e.target === ref.current && close()}>
      <div class="sheet-in">
        <header>
          <h2 id="sheet-title">{title}</h2>
          <button class="icon-btn" onClick={close} aria-label={t('close')}><Icon name="x" /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export function DetailsSheet({ dish, session, onClose }: { dish: Dish; session: string; onClose: () => void }) {
  const { t, text, money, date, list, hours } = useI18n();
  const r = restaurants[dish.restaurant];
  return (
    <Sheet title={text(dish.name)} onClose={onClose}>
      <Photo dish={dish} />
      <p>{text(dish.description)}</p>
      <dl class="group">
        <div><dt>{text(r.name)}</dt><dd>{text(areas[r.area])}</dd></div>
        <div>
          <dt>{r.sample ? t('samplePrice') : t('priceChecked')}</dt>
          <dd>{money(dish.price)}{dish.serves > 1 && `${t('comma')}${t('each', { price: money(perPerson(dish)) })}`}{!r.sample && `${t('comma')}${date(dish.priceChecked)}`}</dd>
        </div>
        {r.hours && <div><dt>{t('hours')}</dt><dd>{hours(r.hours)}</dd></div>}
        <div><dt>{t('offers')}</dt><dd>{list(r.services.map((s) => t(s)))}</dd></div>
      </dl>
      <p class="hint">{t('allergy')}</p>
      <Report dish={dish} session={session} />
    </Sheet>
  );
}

function Report({ dish, session }: { dish: Dish; session: string }) {
  const { t } = useI18n();
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  if (state === 'sent') return <p class="report-done" role="status">{t('sent')}</p>;
  return (
    <details class="report">
      <summary>{t('mistake')}</summary>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          setState('sending');
          try {
            await report(dish.id, String(data.get('reason')), String(data.get('note') ?? ''));
            track('mistake_reported', session, { dish: dish.id, value: String(data.get('reason')) });
            setState('sent');
          } catch {
            setState('failed');
          }
        }}
      >
        <div class="group">
          {(['price', 'photo', 'gone', 'other'] as const).map((k, i) => (
            <label key={k} class="row">
              {t({ price: 'mPrice', photo: 'mPhoto', gone: 'mGone', other: 'mOther' }[k] as 'mPrice')}
              <input type="radio" name="reason" value={k} defaultChecked={i === 0} />
            </label>
          ))}
        </div>
        <label class="field">{t('mNote')}
          <textarea name="note" maxLength={300} rows={2} autocomplete="off" placeholder={t('mNoteEx')} />
        </label>
        {state === 'failed' && <p class="error" role="alert">{t('sendFail')}</p>}
        <button class="btn btn-main" disabled={state === 'sending'}>{t(state === 'sending' ? 'sending' : 'send')}</button>
      </form>
    </details>
  );
}

export function InfoSheet({ kind, onClose }: { kind: 'privacy' | 'credits'; onClose: () => void }) {
  const { t, text } = useI18n();
  return (
    <Sheet title={t(kind)} onClose={onClose}>
      <p>{t(kind === 'privacy' ? 'privacyBody' : 'creditsBody')}</p>
      {kind === 'credits' && (
        <ul class="credits">
          {dishes.map((d) => (
            <li key={d.id}><a href={d.credit.url} target="_blank" rel="noopener">{text(d.name)}</a> <span dir="ltr">{d.credit.author}, {d.credit.license}</span></li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
