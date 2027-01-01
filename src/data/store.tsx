import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { markChats, markDeals, markFans, markFollows, markLiked, markNews, markSaved, nextWords } from './inbox';
import { markThings } from './mark';
import { guessCat } from './search';
import { catalog, cover, demoComment, demoOffers, newcomer, people, type Cat, type Person, type Shot, type Story, type Thing } from './things';
import type { Chat, Deal, Me, Msg, News, Prefs } from './types';

export type { Chat, Deal, Me, Msg, News, Prefs } from './types';

/** Что приходит из редактора: остальное дописываем сами. */
export type Draft = { title: string; text?: string; shots: Shot[]; year?: number };

/** guest смотрит, new только что пришёл, home обжился: вещи, переписки, сделки. */
export type Account = 'guest' | 'new' | 'home';

/**
 * Вся логика POC на моках, в памяти. Бэкенд встанет за эти же методы,
 * экраны про источник данных ничего не знают.
 */
type Store = {
  things: Thing[];
  mine: Thing[];
  /** Чужие вещи без скрытых и без заблокированных людей. */
  others: Thing[];
  /** Мои вещи, которые уехали к другим. */
  gone: Thing[];
  /** Все, кого можно встретить, кроме меня. */
  folk: string[];
  /** Моя вещь, о которой шла речь последней. */
  active: Thing | undefined;
  setActive: (id: string) => void;
  /** Новая вещь. Хватает снимка и названия, историю можно дописать потом. */
  add: (t: { name: string; cat?: Cat; open?: boolean; sample?: Thing }, story: Draft) => Thing;
  /** Ещё одна история про мою вещь. */
  tell: (id: string, story: Draft) => void;
  rewrite: (id: string, story: string, next: Draft) => void;
  drop: (id: string, story: string) => void;
  change: (id: string, next: Partial<Pick<Thing, 'name' | 'cat' | 'secret' | 'front'>>) => void;
  /** Только что дописанная история: страница вещи сама откроется на ней. */
  fresh: string;
  readFresh: () => void;
  setOpen: (id: string, open: boolean) => void;
  remove: (id: string) => void;
  hidden: string[];
  hide: (id: string) => void;
  show: (id: string) => void;

  liked: string[];
  like: (id: string) => void;
  saved: string[];
  save: (id: string) => void;
  follows: string[];
  follow: (who: string) => void;
  /** Мои подписчики, которых знаем по именам. */
  fans: string[];
  /** Сколько их всего. */
  fansN: number;
  followsN: number;
  comment: (id: string, text: string) => void;

  /** Новости, о которых просили сообщать. */
  news: News[];
  readNews: () => void;

  chats: Record<string, Chat>;
  /** Кто ждёт ответа: без запросов, без тихих и без заблокированных. */
  unread: string[];
  /** Кто прямо сейчас печатает. */
  typing: string[];
  write: (who: string, m: { text?: string; thing?: string; shots?: Shot[]; re?: string }) => void;
  readChat: (who: string) => void;
  unreadChat: (who: string) => void;
  muteChat: (who: string) => void;
  dropChat: (who: string) => void;
  dropMsg: (who: string, id: string) => void;
  accept: (who: string) => void;
  blocked: string[];
  block: (who: string) => void;

  deals: Deal[];
  /** Моё живое предложение на чужую вещь. */
  bidOn: (theirs: string) => Deal | undefined;
  /** Что предлагают за мою вещь. */
  offersFor: (mine: string) => Deal[];
  offer: (theirs: string, my: Thing) => void;
  recall: (deal: string) => void;
  answer: (deal: string, yes: boolean) => void;
  /** Встретились и обменялись: вещи меняют хозяев. */
  finish: (deal: string) => void;

  me: Me;
  setMe: (next: Partial<Me>) => void;
  prefs: Prefs;
  setPrefs: (next: Partial<Prefs>) => void;
  account: Account;
  telegram: boolean;
  login: (as?: Exclude<Account, 'guest'>) => void;
  /** Для показа: зайти другим человеком. */
  enter: (as: Exclude<Account, 'guest'>) => void;
  logout: () => void;
  seen: boolean;
  finishStart: () => void;
  toast: string;
  say: (text: string) => void;
};

const Ctx = createContext<Store | null>(null);

const thisYear = new Date().getFullYear();
let count = 0;
const fresh = (kind: string) => `${kind}-${Date.now()}-${count++}`;
const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
const live = (d: Deal) => d.state === 'wait' || d.state === 'yes';

const everything = [...catalog, ...markThings];
const nobody: Me = { name: '', nick: '', bio: '', city: '' };
export const calm: Prefs = { like: true, comment: true, follow: true, message: true, offer: true, night: true, write: 'all', talk: 'all', video: true, big: false };

const toStory = (d: Draft): Story => {
  const now = d.year === undefined || d.year === thisYear;
  return { id: fresh('s'), by: 'me', year: d.year ?? thisYear, at: Date.now(), when: now ? 'Сегодня' : undefined, title: d.title.trim(), text: d.text?.trim() || undefined, shots: d.shots };
};

/** Вошли в аккаунт Марка: всё, что было его, теперь моё. */
const mineNow = (list: Thing[]): Thing[] => {
  const who = (id: string) => (id === 'mark' ? 'me' : id);
  return list.map((t) => ({
    ...t,
    owner: who(t.owner),
    comments: t.comments?.map((m) => ({ ...m, by: who(m.by) })),
    stories: t.stories.map((s) => ({ ...s, by: who(s.by), swap: s.swap && { ...s.swap, to: who(s.swap.to) } })),
  }));
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account>('guest');
  const [things, setThings] = useState<Thing[]>(everything);
  const [hidden, setHidden] = useState<string[]>([]);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [activeId, setActive] = useState('');
  const [liked, setLiked] = useState<string[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const [follows, setFollows] = useState<string[]>([]);
  const [fans, setFans] = useState<string[]>([]);
  const [news, setNews] = useState<News[]>([]);
  const [chats, setChats] = useState<Record<string, Chat>>({});
  const [typing, setTyping] = useState<string[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [me, setMeAll] = useState<Me>(nobody);
  const [prefs, setPrefsAll] = useState<Prefs>(calm);
  const [seen, setSeen] = useState(false);
  const [toast, setToast] = useState('');
  const [tale, setTale] = useState('');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const primed = useRef(false);
  const greeted = useRef(false);
  const met = useRef<string[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const later = useCallback((ms: number, run: () => void) => { timers.current.push(setTimeout(run, ms)); }, []);

  const say = useCallback((text: string) => {
    clearTimeout(toastTimer.current);
    setToast(text);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  }, []);

  const note = useCallback((n: Omit<News, 'id' | 'fresh' | 'at'>) => setNews((all) => [{ ...n, id: fresh('n'), at: Date.now(), fresh: true }, ...all]), []);

  const post = useCallback((who: string, m: Omit<Msg, 'id' | 'at'>) => {
    // Ключ встаёт в конец: в списке сверху тот, с кем говорили последним.
    setChats(({ [who]: old = { msgs: [], unread: 0 }, ...rest }) => ({
      ...rest,
      [who]: { ...old, request: m.by === 'me' ? false : old.request, unread: m.by === 'me' || m.sys ? old.unread : old.unread + 1, msgs: [...old.msgs, { ...m, id: fresh('m'), at: Date.now() }] },
    }));
  }, []);

  /** Ответ с той стороны: сначала «печатает», потом сообщение. */
  const reply = useCallback((who: string, text: string) => {
    later(900, () => setTyping((l) => (l.includes(who) ? l : [...l, who])));
    later(2800, () => {
      setTyping((l) => l.filter((x) => x !== who));
      post(who, { by: who, text });
    });
  }, [later, post]);

  const write = useCallback<Store['write']>((who, m) => {
    post(who, { by: 'me', text: m.text ?? '', thing: m.thing, shots: m.shots, re: m.re });
    // Демо: каждый отвечает один раз, дальше нужен живой человек.
    if (met.current.includes(who) || !people[who]) return;
    met.current.push(who);
    reply(who, (account === 'home' && nextWords[who]) || people[who].hello);
  }, [account, post, reply]);

  const enter = useCallback<Store['enter']>((as) => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    met.current = [];
    setTyping([]);
    setAccount(as);
    setBlocked([]);
    setPrefsAll(calm);
    if (as === 'home') {
      const now = Date.now();
      const was = (seed: string[]) => (l: string[]) => [...new Set([...seed, ...l.filter((x) => x !== 'mark')])];
      const p = people.mark;
      primed.current = true;
      greeted.current = true;
      setThings(mineNow(everything));
      setMeAll({ name: p.name, nick: p.nick, bio: p.bio ?? '', city: p.city ?? '', face: p.face, pin: p.fav });
      setLiked(was(markLiked));
      setSaved(was(markSaved));
      setFollows(was(markFollows));
      setFans(markFans);
      setNews(markNews(now));
      setChats(markChats(now));
      setDeals(markDeals);
      setActive('tripod');
    } else {
      primed.current = false;
      greeted.current = false;
      setThings(everything);
      setMeAll({ ...nobody, ...newcomer });
      [setLiked, setSaved, setFollows, setFans, setHidden].forEach((set) => set([]));
      setNews([]);
      setChats({});
      setDeals([]);
      setActive('');
      // Демо: чтобы в чатах сразу был живой человек.
      later(1500, () => post('rustam', { by: 'rustam', text: 'С новосельем! Если у вещи что-то отвалилось, пиши, починим' }));
    }
  }, [later, post]);

  /** Уже внутри: ничего не меняем. */
  const login = useCallback<Store['login']>((as = 'home') => { if (account === 'guest') enter(as); }, [account, enter]);

  const logout = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setAccount('guest');
    setThings(everything);
    [setHidden, setBlocked, setLiked, setSaved, setFollows, setFans, setTyping].forEach((set) => set([]));
    setNews([]);
    setChats({});
    setDeals([]);
    setMeAll(nobody);
    setPrefsAll(calm);
    setActive('');
    setSeen(false);
  }, []);

  const add = useCallback<Store['add']>((t, story) => {
    const first = toStory(story);
    const name = t.name.trim() || t.sample?.name || 'Без названия';
    const thing: Thing = {
      id: t.sample?.id ?? fresh('my'), owner: 'me', name, cat: t.cat ?? t.sample?.cat ?? guessCat(name), tags: t.sample?.tags,
      tone: t.sample?.tone ?? 'mid', ratio: t.sample?.ratio ?? 1.4, open: t.open, stories: [first], ago: 'сейчас', likes: 0, comments: [],
    };
    setThings((all) => [thing, ...all.filter((x) => x.id !== thing.id)]);
    setActive(thing.id);
    // Демо: первую вещь новичка сразу замечают.
    later(0, () => {
      if (greeted.current) return;
      greeted.current = true;
      const patch = (next: (x: Thing) => Thing) => setThings((all) => all.map((x) => (x.id === thing.id ? next(x) : x)));
      later(2600, () => { patch((x) => ({ ...x, likes: (x.likes ?? 0) + 1 })); note({ kind: 'like', by: 'rustam', thing: thing.id }); });
      later(4200, () => { setFans((f) => [...f, 'timur']); note({ kind: 'follow', by: 'timur' }); });
      later(6000, () => {
        const q = demoComment(thing);
        patch((x) => ({ ...x, comments: [...(x.comments ?? []), { id: fresh('c'), by: q.by, text: q.text, ago: 'сейчас' }] }));
        note({ kind: 'comment', by: q.by, thing: thing.id, text: q.text });
      });
    });
    return thing;
  }, [later, note]);

  const value = useMemo<Store>(() => {
    const mine = things.filter((t) => t.owner === 'me');
    const patch = (id: string, next: (t: Thing) => Thing) => setThings((all) => all.map((t) => (t.id === id ? next(t) : t)));
    const patchChat = (who: string, next: Partial<Chat>) => setChats((all) => (all[who] ? { ...all, [who]: { ...all[who], ...next } } : all));
    const patchDeal = (id: string, state: Deal['state']) => setDeals((all) => all.map((d) => (d.id === id ? { ...d, state } : d)));
    const byYear = (list: Story[]) => [...list].sort((a, b) => b.year - a.year);
    return {
      things,
      mine,
      others: things.filter((t) => t.owner !== 'me' && !t.secret && !hidden.includes(t.id) && !blocked.includes(t.owner)),
      gone: things.filter((t) => t.owner !== 'me' && t.stories.some((s) => s.swap?.to === 'me')),
      folk: Object.keys(people).filter((id) => id !== 'thingo' && !(id === 'mark' && account === 'home') && !blocked.includes(id)),
      active: mine.find((t) => t.id === activeId) ?? mine[0],
      setActive,
      add,
      tell: (id, story) => {
        const s = toStory(story);
        // Сортируем по году: можно дописать и то, что было давно.
        patch(id, (t) => ({ ...t, ago: 'сейчас', stories: byYear([s, ...t.stories]) }));
        setActive(id);
        setTale(s.id);
      },
      rewrite: (id, story, d) => patch(id, (t) => ({
        ...t,
        stories: byYear(t.stories.map((s) => (s.id === story ? { ...s, title: d.title.trim(), text: d.text?.trim() || undefined, shots: d.shots, ...(d.year !== undefined && d.year !== s.year ? { year: d.year, when: undefined } : {}) } : s))),
      })),
      drop: (id, story) => patch(id, (t) => ({ ...t, stories: t.stories.filter((s) => s.id !== story) })),
      change: (id, next) => patch(id, (t) => ({ ...t, ...next })),
      fresh: tale,
      readFresh: () => setTale(''),
      setOpen: (id, open) => {
        patch(id, (t) => ({ ...t, open }));
        if (!open) return;
        setActive(id);
        // Демо: на первую открытую вещь новичка по одному приходят предложения.
        if (primed.current) return;
        primed.current = true;
        demoOffers.forEach((theirs, k) => later(3500 + k * 3500, () => {
          const t = catalog.find((x) => x.id === theirs);
          if (!t) return;
          const deal: Deal = { id: fresh('d'), who: t.owner, from: t.owner, mine: id, theirs, state: 'wait' };
          setDeals((all) => [...all, deal]);
          post(t.owner, { by: t.owner, text: '', deal: deal.id });
          note({ kind: 'offer', by: t.owner, thing: id, text: t.name });
        }));
      },
      remove: (id) => {
        setThings((all) => all.filter((t) => t.id !== id));
        setDeals((all) => all.map((d) => (d.mine === id && live(d) ? { ...d, state: 'off' } : d)));
        setNews((all) => all.filter((n) => n.thing !== id));
      },
      hidden,
      hide: (id) => setHidden((h) => [...h, id]),
      show: (id) => setHidden((h) => h.filter((x) => x !== id)),

      liked,
      like: (id) => setLiked((l) => flip(l, id)),
      saved,
      save: (id) => setSaved((l) => flip(l, id)),
      follows,
      follow: (who) => setFollows((l) => flip(l, who)),
      fans,
      fansN: account === 'home' ? people.mark.fans + fans.length - markFans.length : fans.length,
      followsN: account === 'home' ? people.mark.follows + follows.length - markFollows.length : follows.length,
      comment: (id, text) => {
        const t = things.find((x) => x.id === id);
        if (!t) return;
        const put = (by: string, words: string) => patch(id, (x) => ({ ...x, comments: [...(x.comments ?? []), { id: fresh('c'), by, text: words, ago: 'сейчас' }] }));
        put('me', text);
        // Демо: на готовые вопросы хозяин отвечает сам, на свои придётся подождать настоящего.
        const ready = t.owner !== 'me' && t.talk?.find((x) => x.q === text);
        if (ready) later(2600, () => { put(t.owner, `${ready.title}. ${ready.text}`); note({ kind: 'comment', by: t.owner, thing: id, text: ready.title }); });
      },

      news: news.filter((n) => prefs[n.kind] && !blocked.includes(n.by)),
      readNews: () => setNews((all) => (all.some((n) => n.fresh) ? all.map((n) => ({ ...n, fresh: false })) : all)),

      chats: Object.fromEntries(Object.entries(chats).filter(([who]) => !blocked.includes(who))),
      unread: !prefs.message ? [] : Object.keys(chats).filter((who) => chats[who].unread > 0 && !chats[who].muted && !chats[who].request && !blocked.includes(who)),
      typing,
      write,
      readChat: (who) => setChats((all) => (all[who]?.unread ? { ...all, [who]: { ...all[who], unread: 0 } } : all)),
      unreadChat: (who) => patchChat(who, { unread: Math.max(1, chats[who]?.unread ?? 0) }),
      muteChat: (who) => patchChat(who, { muted: !chats[who]?.muted }),
      dropChat: (who) => setChats(({ [who]: _, ...rest }) => rest),
      dropMsg: (who, id) => patchChat(who, { msgs: (chats[who]?.msgs ?? []).filter((m) => m.id !== id) }),
      accept: (who) => patchChat(who, { request: false, unread: 0 }),
      blocked,
      block: (who) => {
        setBlocked((l) => flip(l, who));
        if (!blocked.includes(who)) setFollows((l) => l.filter((x) => x !== who));
      },

      deals,
      bidOn: (theirs) => deals.find((d) => d.from === 'me' && d.theirs === theirs && live(d)),
      offersFor: (id) => (things.find((t) => t.id === id)?.open ? deals.filter((d) => d.mine === id && d.from !== 'me' && d.state === 'wait' && !blocked.includes(d.who)) : []),
      offer: (theirs, my) => {
        const t = things.find((x) => x.id === theirs);
        if (!t) return;
        const deal: Deal = { id: fresh('d'), who: t.owner, from: 'me', mine: my.id, theirs, state: 'wait' };
        setDeals((all) => [...all, deal]);
        post(t.owner, { by: 'me', text: '', deal: deal.id });
        // Демо: первый ответ на предложение.
        if (!met.current.includes(t.owner)) {
          met.current.push(t.owner);
          reply(t.owner, 'Интересно. Дай подумать до вечера');
        }
      },
      recall: (id) => patchDeal(id, 'off'),
      answer: (id, yes) => {
        const d = deals.find((x) => x.id === id);
        if (!d) return;
        patchDeal(id, yes ? 'yes' : 'no');
        post(d.who, { by: 'me', text: yes ? 'По рукам!' : 'В этот раз нет' });
        if (!met.current.includes(d.who)) met.current.push(d.who);
        reply(d.who, yes ? 'Отлично! Когда удобно встретиться?' : 'Жаль. Если что, пиши');
      },
      finish: (id) => {
        const d = deals.find((x) => x.id === id);
        const gave = d && things.find((t) => t.id === d.mine);
        const got = d && things.find((t) => t.id === d.theirs);
        if (!d || !gave || !got) return;
        // Обмен это новая глава у обеих вещей. Прошлые истории уезжают вместе с ними.
        const moved = (t: Thing, by: string, other: Thing): Thing => ({
          ...t, owner: by, open: false, ago: 'сейчас', front: undefined,
          stories: [{ id: `${t.id}-swap-${t.stories.length}`, by, year: thisYear, when: 'Сегодня', at: Date.now(), title: 'Теперь у меня', shots: [cover(t)], swap: { gave: cover(other), name: other.name, to: t.owner } }, ...t.stories],
        });
        setThings((all) => all.map((t) => (t.id === gave.id ? moved(t, d.who, got) : t.id === got.id ? moved(t, 'me', gave) : t)));
        // Остальные разговоры про эти две вещи закрываются сами.
        setDeals((all) => all.map((x) => (x.id === id ? { ...x, state: 'done' } : live(x) && [x.mine, x.theirs].some((t) => t === gave.id || t === got.id) ? { ...x, state: 'off' } : x)));
        setMeAll((m) => (m.pin === gave.id ? { ...m, pin: undefined } : m));
        setActive(got.id);
        post(d.who, { by: 'me', text: 'Обменялись. Вещи уехали вместе с историями', sys: true });
      },

      me,
      setMe: (next) => setMeAll((m) => ({ ...m, ...next })),
      prefs,
      setPrefs: (next) => setPrefsAll((p) => ({ ...p, ...next })),
      account,
      telegram: account !== 'guest',
      login,
      enter,
      logout,
      seen,
      finishStart: () => setSeen(true),
      toast,
      say,
    };
  }, [things, tale, hidden, blocked, activeId, add, liked, saved, follows, fans, news, chats, typing, write, post, reply, later, note, deals, me, prefs, account, login, enter, logout, seen, toast, say]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore вне StoreProvider');
  return s;
}

const mePerson: Person = { name: 'Ты', of: 'тебя', by: 'тобой', nick: '', fans: 0, follows: 0, hello: '' };
export const personOf = (who: string): Person => people[who] ?? mePerson;
export const ownerOf = (t: Thing) => personOf(t.owner);
