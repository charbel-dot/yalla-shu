import { useEffect, useRef, useState } from 'preact/hooks';
import { useI18n } from './i18n';
import { Icon } from './icons';
import { photo, restaurants } from './menu';
import { reducedMotion } from './spring';
import type { Dish } from './types';

const STEPS = 11;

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
  const [pick, setPick] = useState<{ dish: Dish; hot: string } | null>(null);
  const timer = useRef(0);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const finish = (d: Dish) => {
    clearTimeout(timer.current);
    navigator.vibrate?.(15);
    p.onShow(d);
  };

  // The highlight steps down the list, slows, and settles on the chosen dish.
  const choose = () => {
    if (pick) return finish(pick.dish);
    const dish = p.onPick();
    if (!dish) return;
    if (reducedMotion() || p.likes.length === 1) return finish(dish);
    const n = p.likes.length;
    const at = p.likes.indexOf(dish);
    const step = (left: number) => {
      const i = (((at - left) % n) + n) % n;
      setPick({ dish, hot: p.likes[i].id });
      list.current?.children[i]?.scrollIntoView({ block: 'nearest' });
      timer.current = window.setTimeout(() => (left ? step(left - 1) : finish(dish)), left ? 60 + (STEPS - left) * 14 : 520);
    };
    step(STEPS);
  };

  return (
    <div class="shortlist">
      <header class="bar">
        <button class="icon-btn" onClick={p.onBack} aria-label={t('back')}><Icon name="back" flip /></button>
        <span />
        <button class="text-btn" onClick={p.onStartOver}>{t('startOver')}</button>
      </header>

      {p.likes.length === 0 ? (
        <div class="empty">
          <h1>{t('tableEmpty')}</h1>
          <button class="btn btn-main" onClick={p.onMore}>{t('more')}</button>
        </div>
      ) : (
        <>
          <h1>{t('tableTitle')}</h1>
          <ul class="group" ref={list} inert={!!pick}>
            {p.likes.map((d) => (
              <li key={d.id} class="like" data-hot={pick?.hot === d.id}>
                <button class="like-main" onClick={() => p.onChoose(d)}
                  aria-label={t('chooseDish', { dish: text(d.name), place: text(restaurants[d.restaurant].name), price: money(d.price) })}>
                  <img src={photo(d, 'plate')} alt="" width="240" height="240" />
                  <span class="like-text">
                    <b>{text(d.name)}</b>
                    <span>{text(restaurants[d.restaurant].name)}</span>
                  </span>
                  <span class="price">{money(d.price)}</span>
                </button>
                <button class="icon-btn" onClick={() => p.onRemove(d)} aria-label={t('remove', { dish: text(d.name) })}><Icon name="x" /></button>
              </li>
            ))}
          </ul>
          <div class="dock">
            <p>{t('tableHow')}</p>
            <button class="btn btn-main" onClick={choose}>{t(pick ? 'skip' : 'pick')}</button>
            <button class="btn" onClick={p.onMore} disabled={!!pick}>{t('more')}</button>
            <span class="sr-only" role="status">{pick && t('picking')}</span>
          </div>
        </>
      )}
    </div>
  );
}
