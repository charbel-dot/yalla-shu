import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Deck } from './Deck';
import { DetailsSheet, InfoSheet } from './Sheets';
import { I18nContext, initialLang, makeI18n } from './i18n';
import { dishById, dishes, restaurants } from './menu';
import { moodOf, setMood } from './mood';
import { buildDeck, pickOne } from './rank';
import { Result } from './Result';
import { Start } from './Start';
import { load, loadSession, save, saveSession } from './store';
import { Table } from './Table';
import { track } from './track';
import type { Dish, Filters, Session } from './types';

type Screen = 'start' | 'deck' | 'table' | 'result';
const go = (s: Screen) => {
  location.hash = s === 'start' ? '' : s;
};
const readScreen = (): Screen => {
  const s = location.hash.slice(1);
  return s === 'deck' || s === 'table' || s === 'result' ? s : 'start';
};

export function App() {
  const [lang, setLang] = useState(initialLang);
  const [session, setSession] = useState<Session | null>(loadSession);
  const [hash, setHash] = useState<Screen>(readScreen);
  const [details, setDetails] = useState<Dish | null>(null);
  const [info, setInfo] = useState<'privacy' | 'credits' | null>(null);
  const [toast, setToast] = useState<{ text: string; quiet?: boolean } | null>(null);
  const main = useRef<HTMLElement>(null);
  const firstRender = useRef(true);
  const i18n = useMemo(() => makeI18n(lang), [lang]);
  const { t, text } = i18n;

  const screen: Screen = !session || (hash === 'result' && !session.pick) ? 'start' : hash;

  useEffect(() => {
    const onHash = () => {
      setDetails(null);
      setHash(readScreen());
    };
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => saveSession(session), [session]);

  // The start screen sets its own colour from the chosen craving.
  const mood = screen === 'deck' ? moodOf(dishById.get(session!.deck[session!.index]))
    : screen === 'result' ? moodOf(dishById.get(session!.pick!))
      : (session?.filters.craving ?? 'anything');
  useLayoutEffect(() => {
    if (screen !== 'start') setMood(mood, false);
  }, [screen, mood]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    save('lang', lang);
  }, [lang]);

  useEffect(() => {
    scrollTo(0, 0);
    // Move screen readers to the new screen, but leave the first load alone.
    if (!firstRender.current) main.current?.focus({ preventScroll: true });
    firstRender.current = false;
  }, [screen]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  const start = (filters: Filters) => {
    const deck = buildDeck({ dishes, restaurants, filters, seen: load('seen', {}) });
    if (!deck.length) return setToast({ text: i18n.count(0) });
    const next: Session = {
      id: crypto.randomUUID(), filters, deck, index: 0, swipes: [], likes: [], shown: [], canUndo: false, pick: null, rejected: [],
    };
    setSession(next);
    save('area', filters.area);
    track('session_started', next.id, { filters });
    track('deck_shown', next.id, { value: String(deck.length) });
    go('deck');
  };

  if (!session || screen === 'start') {
    return shell(
      <Start
        initial={session?.filters}
        resume={session && session.index < session.deck.length ? () => go('deck') : undefined}
        onStart={start}
        onLang={() => setLang(lang === 'en' ? 'ar' : 'en')}
        onInfo={setInfo}
        onToast={(x) => setToast({ text: x })}
      />,
    );
  }

  const likes = session.likes.map((id) => dishById.get(id)).filter((d): d is Dish => !!d);

  const openDetails = (d: Dish) => {
    track('details_opened', session.id, { dish: d.id });
    setDetails(d);
  };

  const swipe = (liked: boolean) => {
    const id = session.deck[session.index];
    const dish = id && dishById.get(id);
    if (!dish) return;
    if (liked) navigator.vibrate?.(12);
    track(liked ? 'card_liked' : 'card_passed', session.id, { dish: id });
    save('seen', { ...load<Record<string, number>>('seen', {}), [id]: Date.now() });
    setSession({
      ...session,
      index: session.index + 1,
      swipes: [...session.swipes, { id, liked }],
      likes: liked ? [...session.likes, id] : session.likes,
      shown: [...session.shown, id],
      canUndo: true,
      rejected: [],
    });
    setToast({ text: t(liked ? 'liked' : 'passed', { dish: text(dish.name) }), quiet: true });
  };

  const undo = () => {
    const last = session.swipes.at(-1);
    if (!session.canUndo || !last) return;
    track('swipe_undone', session.id, { dish: last.id });
    setSession({
      ...session,
      index: session.index - 1,
      swipes: session.swipes.slice(0, -1),
      likes: session.likes.filter((x) => x !== last.id),
      shown: session.shown.filter((x) => x !== last.id),
      canUndo: false,
    });
    setToast({ text: t('undone', { dish: text(dishById.get(last.id)!.name) }), quiet: true });
  };

  const more = () => {
    const current = session.index < session.deck.length ? session.deck.slice(session.index, session.index + 1) : [];
    const shown = [...session.shown, ...current];
    const deck = buildDeck({ dishes, restaurants, filters: session.filters, swipes: session.swipes, shown, seen: load('seen', {}) });
    if (!deck.length) return setToast({ text: t('noMore') });
    track('deck_shown', session.id, { value: String(deck.length) });
    setSession({ ...session, deck, index: 0, shown, canUndo: false });
    go('deck');
  };

  const nextPick = (rejected: string[]) =>
    pickOne(likes.filter((d) => !rejected.includes(d.id)), dishes, session.filters, session.swipes);

  const pick = () => {
    const d = nextPick([]);
    if (d) track('pick_requested', session.id, { dish: d.id });
    return d;
  };

  const show = (d: Dish) => {
    setSession({ ...session, pick: d.id, rejected: [] });
    go('result');
  };

  const reject = () => {
    const rejected = [...session.rejected, session.pick!];
    const d = nextPick(rejected);
    if (d) {
      track('pick_requested', session.id, { dish: d.id });
      setSession({ ...session, rejected, pick: d.id });
    } else {
      setSession({ ...session, rejected: [] });
      go('table');
    }
  };

  const startOver = () => {
    setSession(null);
    go('start');
  };

  if (screen === 'deck') {
    return shell(
      <Deck
        key={session.deck[0]}
        session={session} likes={likes} onSwipe={swipe} onUndo={undo} onDetails={openDetails} blocked={!!details}
        onBack={() => go('start')} onTable={() => go('table')} onMore={more}
      />,
    );
  }
  if (screen === 'table') {
    return shell(
      <Table
        likes={likes} onBack={() => go('deck')} onPick={pick} onShow={show} onMore={more} onStartOver={startOver}
        onChoose={(d) => {
          track('dish_chosen', session.id, { dish: d.id });
          show(d);
        }}
        onRemove={(d) => setSession({ ...session, likes: session.likes.filter((x) => x !== d.id) })}
      />,
    );
  }
  const picked = dishById.get(session.pick!);
  return picked
    ? shell(
        <Result
          key={picked.id}
          dish={picked} session={session} onReject={reject} onBack={() => go('table')} onDetails={openDetails}
          onToast={(x) => setToast({ text: x })}
        />,
      )
    : null;

  function shell(children: preact.ComponentChildren) {
    return (
      <I18nContext.Provider value={i18n}>
        <main ref={main} tabIndex={-1} class={`screen screen-${screen}`} key={screen}>
          {children}
        </main>
        <div class={toast && !toast.quiet ? 'toast show' : 'toast'} role="status" aria-live="polite">
          {toast?.text}
        </div>
        {details && <DetailsSheet dish={details} onClose={() => setDetails(null)} session={session?.id ?? ''} />}
        {info && <InfoSheet kind={info} onClose={() => setInfo(null)} />}
      </I18nContext.Provider>
    );
  }
}
