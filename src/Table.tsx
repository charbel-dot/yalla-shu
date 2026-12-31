import { useEffect, useRef, useState } from 'preact/hooks';
import { useI18n } from './i18n';
import { Icon } from './icons';
import { photo, restaurants } from './menu';
import { reducedMotion } from './spring';
import type { Dish } from './types';

const SPIN_MS = 2100;
const MAX_ON_TABLE = 10;

export function Table(p: {
  likes: Dish[];
  onBack: () => void;
  onPick: () => Dish | undefined;
  onShow: (d: Dish) => void;
  onChoose: (d: Dish) => void;
  onRemove: (d: Dish) => void;
  onMore: () => void;
  onStartOver: () => void;
}) {
  const { t, text, money } = useI18n();
  const [spin, setSpin] = useState<{ turn: number; dish: Dish } | null>(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Keep the picked dish on the table even when there are more likes than room.
  const recent = p.likes.slice(-MAX_ON_TABLE);
  const plates = spin && !recent.includes(spin.dish) ? [spin.dish, ...recent.slice(1)] : recent;
  const angle = (i: number) => (360 / plates.length) * i;

  const finish = (d: Dish) => {
    clearTimeout(timer.current);
    navigator.vibrate?.([15, 40, 30]);
    p.onShow(d);
  };

  const pick = () => {
    if (spin) return finish(spin.dish);
    const d = p.onPick();
    if (!d) return;
    if (reducedMotion() || p.likes.length === 1) return finish(d);
    const at = Math.max(recent.indexOf(d), 0);
    // Plate 0 sits at the top, so turning back by its angle brings a plate there.
    setSpin({ dish: d, turn: 1080 - (360 / recent.length) * at });
    timer.current = window.setTimeout(() => finish(d), SPIN_MS + 250);
  };

  return (
    <div class="table-screen">
      <header class="bar">
        <button class="icon-btn" onClick={p.onBack} aria-label={t('back')}><Icon name="back" flip /></button>
        <h1>{t('tableTitle')}</h1>
        <button class="text-btn" onClick={p.onStartOver}>{t('startOver')}</button>
      </header>

      {p.likes.length === 0 ? (
        <div class="empty">
          <div class="sofra" aria-hidden="true" />
          <p>{t('tableEmpty')}</p>
          <button class="btn btn-lemon" onClick={p.onMore}>{t('more')}</button>
        </div>
      ) : (
        <div class="table-layout">
          <div class="table-top">
            <div class="sofra-wrap" aria-hidden="true">
              <div class="sofra" data-spin={!!spin} style={{ '--turn': `${spin?.turn ?? 0}deg`, '--spin': `${SPIN_MS}ms`, '--plate': `${plates.length > 7 ? 22 : plates.length > 4 ? 28 : 34}cqw` }}>
                {plates.map((d, i) => (
                  <span key={d.id} class="seat" style={{ '--at': `${angle(i)}deg`, '--r': plates.length === 1 ? '0cqw' : undefined }}>
                    <img src={photo(d, 'plate')} alt="" width="240" height="240" />
                  </span>
                ))}
              </div>
              <span class="pointer" />
            </div>
            <button class="btn btn-lemon" onClick={pick}><Icon name="shuffle" /> {t(spin ? 'skip' : 'pick')}</button>
            <p class="sr-only" role="status">{spin && t('picking')}</p>
          </div>

          <ul class="likes" inert={!!spin}>
            {p.likes.map((d) => (
              <li key={d.id}>
                <button class="like-main" onClick={() => p.onChoose(d)} aria-label={t('chooseDish', { dish: text(d.name) })}>
                  <img src={photo(d, 'plate')} alt="" width="240" height="240" />
                  <span class="like-text">
                    <b>{text(d.name)}</b>
                    <span>{text(restaurants[d.restaurant].name)}{t('comma')}{money(d.price)}</span>
                  </span>
                  <span class="like-go">{t('choose')}</span>
                </button>
                <button class="icon-btn" onClick={() => p.onRemove(d)} aria-label={t('remove', { dish: text(d.name) })}><Icon name="x" /></button>
              </li>
            ))}
            <li><button class="btn btn-outline" onClick={p.onMore}>{t('more')}</button></li>
          </ul>
        </div>
      )}
    </div>
  );
}
