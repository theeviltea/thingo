import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { guessCat } from './search';
import { catalog, cover, demoOffers, demoQuestion, myPortrait, people, type Cat, type Person, type Shot, type Story, type Thing } from './things';

export type Me = { name: string; bio: string; face?: Shot };

/** Что приходит из редактора: остальное дописываем сами. */
export type Draft = { title: string; text?: string; shots: Shot[]; year?: number; ask?: Story['ask'] };

/** Вопрос про вещь, на который ещё не ответили. */
export type Question = { thing: string; by: string; text: string };

/**
 * Вся логика POC на моках, в памяти. Бэкенд встанет за эти же методы,
 * экраны про источник данных ничего не знают.
 */
type Store = {
  things: Thing[];
  mine: Thing[];
  others: Thing[];
  /** Моя вещь, о которой шла речь последней. */
  active: Thing | undefined;
  setActive: (id: string) => void;
  /** Новая вещь. Хватает снимка и названия, историю можно дописать потом. */
  add: (t: { name: string; cat?: Cat; open?: boolean; sample?: Thing }, story: Draft) => Thing;
  /** Ещё одна история про мою вещь. */
  tell: (id: string, story: Draft) => void;
  /** «Хочу»: вещь ложится ко мне, а хозяин видит моё имя. Второй раз отменяет. */
  wish: (id: string) => void;
  wished: Thing[];
  /** Спросить хозяина. Его ответ станет новой главой вещи. */
  ask: (id: string, text: string) => void;
  /** Мои вопросы без ответа. */
  asked: Question[];
  /** Вопросы ко мне. */
  questions: Question[];
  setOpen: (id: string, open: boolean) => void;
  remove: (id: string) => void;
  /** Мои исходящие: id чужой вещи -> id моей. */
  sent: Record<string, string>;
  offer: (thingId: string, myId: string) => void;
  recall: (thingId: string) => void;
  /** Входящие предложения на мою вещь. */
  offersFor: (myId: string) => Thing[];
  skip: (myId: string, thingId: string) => void;
  swap: (myId: string, thingId: string) => void;
  me: Me;
  setMe: (next: Partial<Me>) => void;
  telegram: boolean;
  login: () => void;
  seen: boolean;
  finishStart: () => void;
  toast: string;
  say: (text: string) => void;
};

const Ctx = createContext<Store | null>(null);

const thisYear = new Date().getFullYear();

const toStory = (d: Draft): Story => {
  const now = d.year === undefined || d.year === thisYear;
  return {
    id: `s-${Date.now()}`,
    by: 'me',
    year: d.year ?? thisYear,
    at: Date.now(),
    when: now ? 'Сегодня' : undefined,
    title: d.title.trim(),
    text: d.text?.trim() || undefined,
    shots: d.shots,
    ask: d.ask,
  };
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [things, setThings] = useState<Thing[]>(catalog);
  const [activeId, setActive] = useState('');
  const [sent, setSent] = useState<Record<string, string>>({});
  const [inbox, setInbox] = useState<Record<string, string[]>>({});
  const [asked, setAsked] = useState<Question[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [me, setMeAll] = useState<Me>({ name: '', bio: '' });
  const [telegram, setTelegram] = useState(false);
  const [seen, setSeen] = useState(false);
  const [toast, setToast] = useState('');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const primed = useRef(false);
  const greeted = useRef(false);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  const say = useCallback((text: string) => {
    clearTimeout(toastTimer.current);
    setToast(text);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  }, []);

  const add = useCallback<Store['add']>((t, story) => {
    const first = toStory(story);
    const name = t.name.trim() || t.sample?.name || 'Без названия';
    const thing: Thing = {
      id: t.sample?.id ?? `my-${Date.now()}`, owner: 'me', name, cat: t.cat ?? t.sample?.cat ?? guessCat(name), tags: t.sample?.tags,
      tone: t.sample?.tone ?? 'mid', ratio: t.sample?.ratio ?? 1.4, open: t.open, stories: [first],
    };
    setThings((all) => [thing, ...all.filter((x) => x.id !== thing.id)]);
    setActive(thing.id);
    // Демо: первую вещь сразу замечают. Один такую хочет, вторая спрашивает.
    if (!greeted.current) {
      greeted.current = true;
      timers.current.push(setTimeout(() => setThings((all) => all.map((x) => (x.id === thing.id ? { ...x, want: ['timur'] } : x))), 2600));
      timers.current.push(setTimeout(() => setQuestions((q) => [...q, { thing: thing.id, ...demoQuestion(thing) }]), 5200));
    }
    return thing;
  }, []);

  const value = useMemo<Store>(() => {
    const mine = things.filter((t) => t.owner === 'me');
    const patch = (id: string, next: (t: Thing) => Thing) => setThings((all) => all.map((t) => (t.id === id ? next(t) : t)));
    return {
      things,
      mine,
      others: things.filter((t) => t.owner !== 'me'),
      active: mine.find((t) => t.id === activeId) ?? mine[0],
      setActive,
      add,
      tell: (id, story) => {
        // Сортируем по году: можно дописать и то, что было давно.
        patch(id, (t) => ({ ...t, stories: [toStory(story), ...t.stories].sort((a, b) => b.year - a.year) }));
        if (story.ask) setQuestions((q) => q.filter((x) => x.thing !== id || x.text !== story.ask?.text));
        setActive(id);
      },
      wish: (id) => patch(id, (t) => ({ ...t, want: t.want?.includes('me') ? t.want.filter((x) => x !== 'me') : [...(t.want ?? []), 'me'] })),
      wished: things.filter((t) => t.owner !== 'me' && t.want?.includes('me')),
      ask: (id, text) => {
        const t = things.find((x) => x.id === id);
        if (!t) return;
        setAsked((a) => [...a.filter((x) => x.thing !== id || x.text !== text), { thing: id, by: 'me', text }]);
        // Демо: на готовые вопросы хозяин отвечает сам, на свои придётся подождать настоящего.
        const ready = t.talk?.find((x) => x.q === text);
        if (!ready) return;
        timers.current.push(setTimeout(() => {
          patch(id, (x) => ({ ...x, stories: [{ id: `${id}-a${x.stories.length}`, by: t.owner, year: thisYear, at: Date.now(), when: 'Сегодня', title: ready.title, text: ready.text, shots: [], ask: { by: 'me', text } }, ...x.stories] }));
          setAsked((a) => a.filter((x) => x.thing !== id || x.text !== text));
          say(people[t.owner]?.she ? `${people[t.owner].name} ответила` : `${people[t.owner]?.name} ответил`);
        }, 3200));
      },
      asked,
      questions: questions.filter((q) => mine.some((t) => t.id === q.thing)),
      setOpen: (id, open) => {
        patch(id, (t) => ({ ...t, open }));
        if (!open) return;
        setActive(id);
        // Демо: на первую открытую вещь по одному приходят предложения.
        if (primed.current) return;
        primed.current = true;
        demoOffers.forEach((other, k) => {
          timers.current.push(setTimeout(() => setInbox((b) => ({ ...b, [id]: [...(b[id] ?? []), other] })), 3500 + k * 3500));
        });
      },
      remove: (id) => {
        setThings((all) => all.filter((t) => t.id !== id));
        setSent((s) => Object.fromEntries(Object.entries(s).filter(([, v]) => v !== id)));
      },
      sent,
      offer: (thingId, myId) => setSent((s) => ({ ...s, [thingId]: myId })),
      recall: (thingId) => setSent(({ [thingId]: _, ...rest }) => rest),
      offersFor: (myId) => (things.find((t) => t.id === myId)?.open ? (inbox[myId] ?? []) : []).flatMap((id) => things.find((t) => t.id === id && t.owner !== 'me') ?? []),
      skip: (myId, thingId) => setInbox((b) => ({ ...b, [myId]: (b[myId] ?? []).filter((x) => x !== thingId) })),
      swap: (myId, thingId) => {
        const gave = things.find((t) => t.id === myId);
        const got = things.find((t) => t.id === thingId);
        if (!gave || !got) return;
        const from = got.owner;
        // Обмен это новая глава у обеих вещей. Прошлые истории уезжают вместе с ними.
        const moved = (t: Thing, by: string, other: Thing): Thing => ({
          ...t, owner: by, open: false, want: t.want?.filter((x) => x !== by),
          stories: [{ id: `${t.id}-swap-${t.stories.length}`, by, year: thisYear, when: 'Сегодня', at: Date.now(), title: 'Теперь у меня', shots: [cover(t)], swap: { gave: cover(other), name: other.name, to: t.owner } }, ...t.stories],
        });
        setThings((all) => all.map((t) => (t.id === myId ? moved(t, from, got) : t.id === thingId ? moved(t, 'me', gave) : t)));
        setInbox(({ [myId]: _, ...rest }) => rest);
        setSent((s) => Object.fromEntries(Object.entries(s).filter(([k, v]) => k !== thingId && v !== myId)));
        setActive(thingId);
      },
      me: { ...me, face: me.face ?? (telegram || mine.length ? myPortrait : undefined) },
      setMe: (next) => setMeAll((m) => ({ ...m, ...next })),
      telegram,
      login: () => setTelegram(true),
      seen,
      finishStart: () => setSeen(true),
      toast,
      say,
    };
  }, [things, activeId, add, sent, inbox, asked, questions, me, telegram, seen, toast, say]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore вне StoreProvider');
  return s;
}

export const personOf = (who: string): Person => people[who] ?? { name: 'Ты', of: 'тебя', by: 'тобой' };
export const ownerOf = (t: Thing) => personOf(t.owner);
