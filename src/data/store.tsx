import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { guessCat } from './search';
import { catalog, demoOffers, people, type Cat, type Person, type Shot, type Thing } from './things';

/** Состоявшийся обмен: кто что отдал. */
export type Deal = { id: string; a: { who: string; thing: Thing }; b: { who: string; thing: Thing } };

export type Me = { name: string; bio: string; face?: Shot };

/**
 * Вся логика POC на моках, в памяти. Бэкенд встанет за эти же методы,
 * экраны про источник данных ничего не знают.
 */
type Store = {
  things: Thing[];
  mine: Thing[];
  others: Thing[];
  /** Вещь, которой сейчас меняешься. */
  active: Thing | undefined;
  setActive: (id: string) => void;
  add: (t: { name: string; words?: string; shots: Shot[]; cat?: Cat; tags?: string; tone?: Thing['tone']; id?: string }) => Thing;
  remove: (id: string) => void;
  /** Мои исходящие: id чужой вещи -> id моей. */
  sent: Record<string, string>;
  offer: (thingId: string, myId: string) => void;
  recall: (thingId: string) => void;
  /** Входящие предложения на мою вещь. */
  offersFor: (myId: string) => Thing[];
  skip: (myId: string, thingId: string) => void;
  swap: (myId: string, thingId: string) => void;
  deals: Deal[];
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

export function StoreProvider({ children }: { children: ReactNode }) {
  const [things, setThings] = useState<Thing[]>(catalog);
  const [activeId, setActive] = useState('');
  const [sent, setSent] = useState<Record<string, string>>({});
  const [inbox, setInbox] = useState<Record<string, string[]>>({});
  const [deals, setDeals] = useState<Deal[]>([]);
  const [me, setMeAll] = useState<Me>({ name: '', bio: '' });
  const [telegram, setTelegram] = useState(false);
  const [seen, setSeen] = useState(false);
  const [toast, setToast] = useState('');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const primed = useRef(false);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  const say = useCallback((text: string) => {
    clearTimeout(toastTimer.current);
    setToast(text);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  }, []);

  const add = useCallback<Store['add']>((t) => {
    const thing: Thing = { id: t.id ?? `my-${Date.now()}`, owner: 'me', name: t.name.trim() || 'Без названия', words: t.words?.trim() ?? '', cat: t.cat ?? guessCat(t.name), tags: t.tags, tone: t.tone ?? 'mid', ratio: 1.4, shots: t.shots };
    setThings((all) => [thing, ...all.filter((x) => x.id !== thing.id)]);
    setActive(thing.id);
    // Демо: на первую выложенную вещь по одному приходят предложения.
    if (!primed.current) {
      primed.current = true;
      demoOffers.forEach((id, k) => {
        timers.current.push(setTimeout(() => setInbox((b) => ({ ...b, [thing.id]: [...(b[thing.id] ?? []), id] })), 5000 + k * 3500));
      });
    }
    return thing;
  }, []);

  const value = useMemo<Store>(() => {
    const mine = things.filter((t) => t.owner === 'me');
    return {
      things,
      mine,
      others: things.filter((t) => t.owner !== 'me'),
      active: mine.find((t) => t.id === activeId) ?? mine[0],
      setActive,
      add,
      remove: (id) => {
        setThings((all) => all.filter((t) => t.id !== id));
        setSent((s) => Object.fromEntries(Object.entries(s).filter(([, v]) => v !== id)));
      },
      sent,
      offer: (thingId, myId) => setSent((s) => ({ ...s, [thingId]: myId })),
      recall: (thingId) => setSent(({ [thingId]: _, ...rest }) => rest),
      offersFor: (myId) => (inbox[myId] ?? []).flatMap((id) => things.find((t) => t.id === id && t.owner !== 'me') ?? []),
      skip: (myId, thingId) => setInbox((b) => ({ ...b, [myId]: (b[myId] ?? []).filter((x) => x !== thingId) })),
      swap: (myId, thingId) => {
        const gave = things.find((t) => t.id === myId);
        const got = things.find((t) => t.id === thingId);
        if (!gave || !got) return;
        const to = got.owner;
        setDeals((all) => [{ id: `${myId}-${thingId}-${all.length}`, a: { who: 'me', thing: gave }, b: { who: to, thing: got } }, ...all]);
        setThings((all) => all.map((t) => (t.id === myId ? { ...t, owner: to } : t.id === thingId ? { ...t, owner: 'me' } : t)));
        setInbox(({ [myId]: _, ...rest }) => rest);
        setSent((s) => Object.fromEntries(Object.entries(s).filter(([k, v]) => k !== thingId && v !== myId)));
        setActive(thingId);
      },
      deals,
      me,
      setMe: (next) => setMeAll((m) => ({ ...m, ...next })),
      telegram,
      login: () => setTelegram(true),
      seen,
      finishStart: () => setSeen(true),
      toast,
      say,
    };
  }, [things, activeId, add, sent, inbox, deals, me, telegram, seen, toast, say]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore вне StoreProvider');
  return s;
}

export const personOf = (who: string): Person => people[who] ?? { name: 'Ты', of: 'тебя', by: 'тобой', face: '' };
export const ownerOf = (t: Thing) => personOf(t.owner);
