import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { guessCat } from './search';
import { catalog, cover, demoComment, demoOffers, myPortrait, people, type Cat, type Person, type Shot, type Story, type Thing } from './things';

export type Me = { name: string; bio: string; face?: Shot };

/** Что приходит из редактора: остальное дописываем сами. */
export type Draft = { title: string; text?: string; shots: Shot[]; year?: number };

/** Сообщение в переписке. `thing`: к нему приложена вещь. */
export type Msg = { id: string; by: string; text: string; ago: string; thing?: string };

/** Событие под колокольчиком. */
export type News = { id: string; kind: 'like' | 'follow' | 'comment' | 'offer'; by: string; thing?: string; text?: string; fresh: boolean };

/**
 * Вся логика POC на моках, в памяти. Бэкенд встанет за эти же методы,
 * экраны про источник данных ничего не знают.
 */
type Store = {
  things: Thing[];
  mine: Thing[];
  /** Чужие вещи без скрытых. */
  others: Thing[];
  /** Моя вещь, о которой шла речь последней. */
  active: Thing | undefined;
  setActive: (id: string) => void;
  /** Новая вещь. Хватает снимка и названия, историю можно дописать потом. */
  add: (t: { name: string; cat?: Cat; open?: boolean; sample?: Thing }, story: Draft) => Thing;
  /** Ещё одна история про мою вещь. */
  tell: (id: string, story: Draft) => void;
  /** Только что дописанная история: страница вещи сама откроется на ней. */
  fresh: string;
  readFresh: () => void;
  setOpen: (id: string, open: boolean) => void;
  remove: (id: string) => void;
  hide: (id: string) => void;

  liked: string[];
  like: (id: string) => void;
  saved: string[];
  save: (id: string) => void;
  follows: string[];
  follow: (who: string) => void;
  /** Мои подписчики. */
  fans: string[];
  comment: (id: string, text: string) => void;

  news: News[];
  readNews: () => void;

  chats: Record<string, Msg[]>;
  unread: string[];
  write: (who: string, text: string, thing?: string) => void;
  readChat: (who: string) => void;

  /** Мои исходящие предложения обмена: id чужой вещи -> id моей. */
  sent: Record<string, string>;
  offer: (thingId: string, my: Thing) => void;
  recall: (thingId: string) => void;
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
const bid = 'Предлагаю обмен';
let count = 0;
const fresh = (kind: string) => `${kind}-${Date.now()}-${count++}`;

const toStory = (d: Draft): Story => {
  const now = d.year === undefined || d.year === thisYear;
  return { id: fresh('s'), by: 'me', year: d.year ?? thisYear, at: Date.now(), when: now ? 'Сегодня' : undefined, title: d.title.trim(), text: d.text?.trim() || undefined, shots: d.shots };
};

const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [things, setThings] = useState<Thing[]>(catalog);
  const [hidden, setHidden] = useState<string[]>([]);
  const [activeId, setActive] = useState('');
  const [liked, setLiked] = useState<string[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const [follows, setFollows] = useState<string[]>([]);
  const [fans, setFans] = useState<string[]>([]);
  const [news, setNews] = useState<News[]>([]);
  const [chats, setChats] = useState<Record<string, Msg[]>>({});
  const [unread, setUnread] = useState<string[]>([]);
  const [sent, setSent] = useState<Record<string, string>>({});
  const [inbox, setInbox] = useState<Record<string, string[]>>({});
  const [me, setMeAll] = useState<Me>({ name: '', bio: '' });
  const [telegram, setTelegram] = useState(false);
  const [seen, setSeen] = useState(false);
  const [toast, setToast] = useState('');
  const [tale, setTale] = useState('');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const primed = useRef(false);
  const greeted = useRef(false);
  const met = useRef<string[]>([]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  const later = useCallback((ms: number, run: () => void) => { timers.current.push(setTimeout(run, ms)); }, []);

  const say = useCallback((text: string) => {
    clearTimeout(toastTimer.current);
    setToast(text);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  }, []);

  const note = useCallback((n: Omit<News, 'id' | 'fresh'>) => setNews((all) => [{ ...n, id: fresh('n'), fresh: true }, ...all]), []);

  const post = useCallback((who: string, m: Omit<Msg, 'id' | 'ago'>) => {
    // Ключ встаёт в конец: в списке сверху тот, с кем говорили последним.
    setChats(({ [who]: old = [], ...rest }) => ({ ...rest, [who]: [...old, { ...m, id: fresh('m'), ago: 'сейчас' }] }));
    if (m.by !== 'me') setUnread((all) => (all.includes(who) ? all : [...all, who]));
  }, []);

  const write = useCallback<Store['write']>((who, text, thing) => {
    post(who, { by: 'me', text, thing });
    // Демо: каждый отвечает один раз, дальше нужен живой человек.
    if (met.current.includes(who) || !people[who]) return;
    met.current.push(who);
    later(2800, () => post(who, { by: who, text: people[who].hello }));
  }, [later, post]);

  const add = useCallback<Store['add']>((t, story) => {
    const first = toStory(story);
    const name = t.name.trim() || t.sample?.name || 'Без названия';
    const thing: Thing = {
      id: t.sample?.id ?? fresh('my'), owner: 'me', name, cat: t.cat ?? t.sample?.cat ?? guessCat(name), tags: t.sample?.tags,
      tone: t.sample?.tone ?? 'mid', ratio: t.sample?.ratio ?? 1.4, open: t.open, stories: [first], ago: 'сейчас', likes: 0, comments: [],
    };
    setThings((all) => [thing, ...all.filter((x) => x.id !== thing.id)]);
    setActive(thing.id);
    // Демо: первую вещь сразу замечают.
    if (!greeted.current) {
      greeted.current = true;
      const patch = (next: (x: Thing) => Thing) => setThings((all) => all.map((x) => (x.id === thing.id ? next(x) : x)));
      later(2600, () => { patch((x) => ({ ...x, likes: (x.likes ?? 0) + 1 })); note({ kind: 'like', by: 'rustam', thing: thing.id }); });
      later(4200, () => { setFans((f) => [...f, 'timur']); note({ kind: 'follow', by: 'timur' }); });
      later(6000, () => {
        const q = demoComment(thing);
        patch((x) => ({ ...x, comments: [...(x.comments ?? []), { id: fresh('c'), by: q.by, text: q.text, ago: 'сейчас' }] }));
        note({ kind: 'comment', by: q.by, thing: thing.id, text: q.text });
      });
    }
    return thing;
  }, [later, note]);

  const value = useMemo<Store>(() => {
    const mine = things.filter((t) => t.owner === 'me');
    const patch = (id: string, next: (t: Thing) => Thing) => setThings((all) => all.map((t) => (t.id === id ? next(t) : t)));
    return {
      things,
      mine,
      others: things.filter((t) => t.owner !== 'me' && !hidden.includes(t.id)),
      active: mine.find((t) => t.id === activeId) ?? mine[0],
      setActive,
      add,
      tell: (id, story) => {
        const s = toStory(story);
        // Сортируем по году: можно дописать и то, что было давно.
        patch(id, (t) => ({ ...t, ago: 'сейчас', stories: [s, ...t.stories].sort((a, b) => b.year - a.year) }));
        setActive(id);
        setTale(s.id);
      },
      fresh: tale,
      readFresh: () => setTale(''),
      setOpen: (id, open) => {
        patch(id, (t) => ({ ...t, open }));
        if (!open) return;
        setActive(id);
        // Демо: на первую открытую вещь по одному приходят предложения.
        if (primed.current) return;
        primed.current = true;
        demoOffers.forEach((other, k) => later(3500 + k * 3500, () => {
          setInbox((b) => ({ ...b, [id]: [...(b[id] ?? []), other] }));
          const t = catalog.find((x) => x.id === other);
          if (t) note({ kind: 'offer', by: t.owner, thing: id, text: t.name });
        }));
      },
      remove: (id) => {
        setThings((all) => all.filter((t) => t.id !== id));
        setSent((s) => Object.fromEntries(Object.entries(s).filter(([, v]) => v !== id)));
        setNews((all) => all.filter((n) => n.thing !== id));
      },
      hide: (id) => setHidden((h) => [...h, id]),

      liked,
      like: (id) => setLiked((l) => flip(l, id)),
      saved,
      save: (id) => setSaved((l) => flip(l, id)),
      follows,
      follow: (who) => setFollows((l) => flip(l, who)),
      fans,
      comment: (id, text) => {
        const t = things.find((x) => x.id === id);
        if (!t) return;
        const put = (by: string, words: string) => patch(id, (x) => ({ ...x, comments: [...(x.comments ?? []), { id: fresh('c'), by, text: words, ago: 'сейчас' }] }));
        put('me', text);
        // Демо: на готовые вопросы хозяин отвечает сам, на свои придётся подождать настоящего.
        const ready = t.talk?.find((x) => x.q === text);
        if (ready) later(2600, () => { put(t.owner, `${ready.title}. ${ready.text}`); note({ kind: 'comment', by: t.owner, thing: id, text: ready.title }); });
      },

      news,
      readNews: () => setNews((all) => (all.some((n) => n.fresh) ? all.map((n) => ({ ...n, fresh: false })) : all)),

      chats,
      unread,
      write,
      readChat: (who) => setUnread((all) => (all.includes(who) ? all.filter((x) => x !== who) : all)),

      sent,
      offer: (thingId, my) => {
        setSent((s) => ({ ...s, [thingId]: my.id }));
        const t = things.find((x) => x.id === thingId);
        if (t) write(t.owner, `${bid}: «${my.name}» на «${t.name}»`, thingId);
      },
      recall: (thingId) => {
        setSent(({ [thingId]: _, ...rest }) => rest);
        // Передумал: предложение уходит и из переписки.
        setChats((all) => Object.fromEntries(Object.entries(all).map(([who, list]) => [who, list.filter((m) => !(m.by === 'me' && m.thing === thingId && m.text.startsWith(bid)))] as const).filter(([, list]) => list.length)));
      },
      offersFor: (myId) => (things.find((t) => t.id === myId)?.open ? (inbox[myId] ?? []) : []).flatMap((id) => things.find((t) => t.id === id && t.owner !== 'me') ?? []),
      skip: (myId, thingId) => setInbox((b) => ({ ...b, [myId]: (b[myId] ?? []).filter((x) => x !== thingId) })),
      swap: (myId, thingId) => {
        const gave = things.find((t) => t.id === myId);
        const got = things.find((t) => t.id === thingId);
        if (!gave || !got) return;
        const from = got.owner;
        // Обмен это новая глава у обеих вещей. Прошлые истории уезжают вместе с ними.
        const moved = (t: Thing, by: string, other: Thing): Thing => ({
          ...t, owner: by, open: false, ago: 'сейчас',
          stories: [{ id: `${t.id}-swap-${t.stories.length}`, by, year: thisYear, when: 'Сегодня', at: Date.now(), title: 'Теперь у меня', shots: [cover(t)], swap: { gave: cover(other), name: other.name, to: t.owner } }, ...t.stories],
        });
        setThings((all) => all.map((t) => (t.id === myId ? moved(t, from, got) : t.id === thingId ? moved(t, 'me', gave) : t)));
        setInbox(({ [myId]: _, ...rest }) => rest);
        setSent((s) => Object.fromEntries(Object.entries(s).filter(([k, v]) => k !== thingId && v !== myId)));
        setActive(thingId);
        met.current.push(from);
        post(from, { by: from, text: 'По рукам! Когда удобно встретиться?', thing: thingId });
      },

      me: { ...me, face: me.face ?? (telegram || mine.length ? myPortrait : undefined) },
      setMe: (next) => setMeAll((m) => ({ ...m, ...next })),
      telegram,
      login: () => {
        if (telegram) return;
        setTelegram(true);
        // Демо: чтобы в чатах сразу был живой человек.
        later(1500, () => post('rustam', { by: 'rustam', text: 'С новосельем! Если у вещи что-то отвалилось, пиши, починим' }));
      },
      seen,
      finishStart: () => setSeen(true),
      toast,
      say,
    };
  }, [things, tale, hidden, activeId, add, liked, saved, follows, fans, news, chats, unread, write, post, later, note, sent, inbox, me, telegram, seen, toast, say]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore вне StoreProvider');
  return s;
}

const mePerson: Person = { name: 'Ты', of: 'тебя', by: 'тобой', fans: 0, follows: 0, hello: '' };
export const personOf = (who: string): Person => people[who] ?? mePerson;
export const ownerOf = (t: Thing) => personOf(t.owner);
