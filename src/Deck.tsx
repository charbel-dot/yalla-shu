import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { useI18n } from './i18n';
import { Icon } from './icons';
import { areas, dishById, photo, restaurants } from './menu';
import { perPerson } from './rank';
import { Spring, project, reducedMotion } from './spring';
import { load, save } from './store';
import type { Dish, Session } from './types';

const THRESHOLD = 0.3; // share of card width
const LOCK_MS = 260; // one physical double-swipe or double-tap must act on one card only

export function Deck(p: {
  session: Session;
  likes: Dish[];
  blocked: boolean;
  onSwipe: (liked: boolean) => void;
  onUndo: () => void;
  onDetails: (d: Dish) => void;
  onBack: () => void;
  onTable: () => void;
  onMore: () => void;
}) {
  const { t, text } = useI18n();
  const { deck, index, swipes, canUndo } = p.session;
  const current = dishById.get(deck[index]);
  const lockedUntil = useRef(0);
  const throwSpeed = useRef(0);

  const swipe = (liked: boolean, velocity = 0): boolean => {
    if (!current || performance.now() < lockedUntil.current) return false;
    lockedUntil.current = performance.now() + LOCK_MS;
    throwSpeed.current = velocity;
    p.onSwipe(liked);
    return true;
  };

  useEffect(() => {
    if (p.blocked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'ArrowRight') swipe(true);
      else if (e.key === 'ArrowLeft') swipe(false);
      else if (e.key === 'ArrowUp' && current) p.onDetails(current);
      else if (e.key === 'Backspace') p.onUndo();
      else return;
      e.preventDefault();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  const likedAt = (i: number) => swipes.find((s) => s.id === deck[i])?.liked ?? false;
  const cards = deck.map((id, i) => ({ id, i })).filter(({ i }) => i >= index - 2 && i <= index + 2);

  return (
    <div class="deck">
      <header class="bar">
        <button class="icon-btn" onClick={p.onBack} aria-label={t('back')}><Icon name="back" flip /></button>
        <h1 class="progress-text">
          {current ? t('progress', { n: index + 1, total: deck.length }) : t('deckDone')}
        </h1>
        <button class="icon-btn" onClick={p.onUndo} disabled={!canUndo} aria-label={t('undo')}><Icon name="undo" /></button>
      </header>
      <div class="pips" aria-hidden="true">
        {deck.map((id, i) => <i key={id} class={i < index ? (likedAt(i) ? 'yes' : 'no') : i === index ? 'now' : ''} />)}
      </div>

      <div class="stack">
        {cards.map(({ id, i }) => (
          <SwipeCard
            key={id} dish={dishById.get(id)!} place={i - index} exit={likedAt(i) ? 1 : -1} throwSpeed={throwSpeed}
            z={deck.length - i} onSwipe={swipe} onTap={p.onDetails}
          />
        ))}
        {!current && (
          <div class="deck-end">
            <h2>{t(p.likes.length ? 'deckLikes' : 'deckNoLikes')}</h2>
            {p.likes.length > 0 && <button class="btn btn-main" onClick={p.onTable}>{t('seeLikes')}</button>}
            <button class={p.likes.length ? 'btn btn-soft' : 'btn btn-main'} onClick={p.onMore}>{t('more')}</button>
            <button class="btn btn-soft" onClick={p.onBack}>{t('changeFilters')}</button>
          </div>
        )}
      </div>

      {/* Right is always "like", in Arabic too, so this row keeps its direction. */}
      <div class="actions" dir="ltr" hidden={!current}>
        <button class="act act-pass" onClick={() => swipe(false)}><Icon name="x" /><span dir="auto">{t('pass')}</span></button>
        <button class="act act-info" onClick={() => current && p.onDetails(current)}><Icon name="info" /><span dir="auto">{t('details')}</span></button>
        <button class="act act-like" onClick={() => swipe(true)}><Icon name="heart" /><span dir="auto">{t('like')}</span></button>
      </div>
      <p class="sr-only">{t('how')}</p>

      <button class="tray" onClick={p.onTable} disabled={!p.likes.length}>
        <span class="tray-plates" aria-hidden="true">
          {p.likes.slice(-5).map((d) => (
            <img key={d.id} src={photo(d, 'plate')} alt="" width="240" height="240" />
          ))}
        </span>
        <span class="tray-label">
          {p.likes.length ? <><b>{t('seeLikes')}</b> <span>{t('likesCount', { n: p.likes.length })}</span></> : t('tableHint')}
        </span>
      </button>
      <span class="sr-only">{current && text(current.name)}</span>
    </div>
  );
}

function SwipeCard({ dish, place, exit, throwSpeed, z, onSwipe, onTap }: {
  dish: Dish;
  /** 0 is the live card, above 0 is waiting behind it, below 0 has left. */
  place: number;
  exit: 1 | -1;
  throwSpeed: { current: number };
  z: number;
  onSwipe: (liked: boolean, velocity: number) => boolean;
  onTap: (d: Dish) => void;
}) {
  const el = useRef<HTMLElement>(null);
  const mounted = useRef(false);
  const dragged = useRef(false);
  const y = useRef(0);
  const spring = useRef<Spring | null>(null);
  spring.current ??= new Spring(0, (x) => {
    const card = el.current;
    if (!card) return;
    const reach = Math.min(Math.abs(x) / (card.offsetWidth * THRESHOLD || 1), 1);
    card.style.transform = `translate3d(${x}px, ${y.current}px, 0) rotate(${x / 24}deg)`;
    card.style.setProperty('--like', x > 0 ? String(reach) : '0');
    card.style.setProperty('--pass', x < 0 ? String(reach) : '0');
  });
  const s = spring.current;

  useLayoutEffect(() => {
    const away = exit * (innerWidth / 2 + el.current!.offsetWidth);
    const still = reducedMotion();
    if (place < 0) {
      if (!mounted.current || still) s.set(away);
      else s.to(away, { velocity: throwSpeed.current || exit * 1100, response: 0.45 });
    } else if (place === 0 && s.x !== 0) {
      y.current = 0;
      if (still) s.set(0);
      else s.to(0, { velocity: 0 });
    }
    mounted.current = true;
  }, [place < 0, place === 0]);

  // Show the gesture once, on the first card anyone ever sees.
  useEffect(() => {
    if (place !== 0 || load('hinted', false) || reducedMotion()) return;
    const id = setTimeout(() => {
      if (s.x !== 0 || dragged.current) return;
      save('hinted', true);
      s.to(0, { velocity: 900, damping: 0.45, response: 0.6 });
    }, 700);
    return () => clearTimeout(id);
  }, [place]);

  useEffect(() => () => s.stop(), []);

  const down = (e: PointerEvent) => {
    if (place !== 0 || !e.isPrimary || e.button !== 0) return;
    dragged.current = false;
    s.stop(); // grab it wherever it is, even mid-flight
    const card = el.current!;
    const from = s.x;
    let startX = e.clientX;
    const startY = e.clientY;
    const trail = [{ x: e.clientX, at: e.timeStamp }];

    const move = (m: PointerEvent) => {
      if (m.pointerId !== e.pointerId) return;
      const dx = m.clientX - startX;
      if (!dragged.current) {
        if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(m.clientY - startY)) return;
        dragged.current = true;
        startX += Math.sign(dx) * 10; // no jump when the drag engages
        card.setPointerCapture(e.pointerId);
      }
      trail.push({ x: m.clientX, at: m.timeStamp });
      while (trail.length > 2 && m.timeStamp - trail[0].at > 90) trail.shift();
      y.current = (m.clientY - startY) * 0.25;
      s.set(from + m.clientX - startX);
    };
    const end = (u: PointerEvent) => {
      if (u.pointerId !== e.pointerId) return;
      card.removeEventListener('pointermove', move);
      card.removeEventListener('pointerup', end);
      card.removeEventListener('pointercancel', end);
      const a = trail[0];
      const b = trail[trail.length - 1];
      const paused = u.timeStamp - b.at > 80;
      const v = paused || b.at === a.at ? 0 : ((b.x - a.x) / (b.at - a.at)) * 1000;
      const rest = s.x + project(v);
      const far = dragged.current && u.type === 'pointerup' && Math.abs(rest) >= card.offsetWidth * THRESHOLD && Math.sign(rest) === Math.sign(s.x);
      if (far && onSwipe(rest > 0, Math.sign(rest) * Math.max(Math.abs(v), 700))) return;
      y.current = 0;
      if (reducedMotion()) s.set(0);
      else s.to(0, { velocity: v, damping: 0.8, response: 0.35 });
    };
    card.addEventListener('pointermove', move);
    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', end);
  };

  return (
    <div class="slot" data-place={Math.min(place, 2)} style={{ zIndex: z }} inert={place !== 0}>
      <article ref={el} class="card" onPointerDown={down}>
        <CardFace dish={dish} live={place === 0} />
        <button
          class="card-hit" tabIndex={-1} aria-hidden="true"
          onClick={() => {
            if (!dragged.current) onTap(dish);
          }}
        />
      </article>
    </div>
  );
}

function CardFace({ dish, live }: { dish: Dish; live: boolean }) {
  const { t, text, money } = useI18n();
  const r = restaurants[dish.restaurant];
  const tags = [...dish.cravings.map((c) => t(c)), ...dish.diet.filter((d) => !(d === 'vegetarian' && dish.diet.includes('vegan'))).map((d) => t(d))].slice(0, 3);
  return (
    <>
      <Photo dish={dish} priority={live ? 'high' : 'low'} />
      <span class="stamp stamp-like" aria-hidden="true">{t('likeStamp')}</span>
      <span class="stamp stamp-pass" aria-hidden="true">{t('passStamp')}</span>
      <div class="card-body">
        <div class="card-head">
          <h2>{text(dish.name)}</h2>
          <p class="price">{money(dish.price)}</p>
        </div>
        <p class="card-where">
          <span>{text(r.name)}{t('comma')}{text(areas[r.area])}</span>
          {dish.serves > 1 && <span>{t('serves', { n: dish.serves })}{t('comma')}{t('each', { price: money(perPerson(dish)) })}</span>}
        </p>
        <ul class="tags">{tags.map((x) => <li key={x}>{x}</li>)}</ul>
      </div>
    </>
  );
}

export function Photo({ dish, priority = 'auto' }: { dish: Dish; priority?: 'high' | 'low' | 'auto' }) {
  const { t, text } = useI18n();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  return (
    <div class="photo">
      {failed ? (
        <div class="photo-fail">
          <p>{t('photoFail')}</p>
          <button class="chip" onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              setAttempt(attempt + 1);
              setFailed(false);
            }}>{t('retry')}</button>
        </div>
      ) : (
        <img fetchpriority={priority} src={photo(dish, 'card') + (attempt ? `?r=${attempt}` : '')} alt={text(dish.name)} width="800" height="1000" draggable={false} onError={() => setFailed(true)} />
      )}
    </div>
  );
}
