import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { markFollows, markLiked, markSaved } from '@/data/inbox';
import { useStore, type Account } from '@/data/store';
import { people, type Cat, type Shot, type Thing } from '@/data/things';
import type { Deal, Msg } from '@/data/types';
import type { IconName } from '@/icons/icons';

import { cols as demoCols, late, pinned, tasteOf, wishes as demoWishes, type Col, type Wish } from './data';
import { entryNow } from './go';

/** Что происходит с обменом. Согласие и завершение это разные вещи. */
export type Stage = 'asked' | 'sent' | 'agreed' | 'half' | 'done' | 'no' | 'off' | 'late';
export type Trade = Deal & { stage: Stage; at?: number };

export type Item = { text: string; icon: IconName; go: () => void };
export type Sheet =
  | { kind: 'gate'; note: string; run: () => void }
  | { kind: 'menu'; title: string; items: Item[] }
  | { kind: 'sure'; title: string; note: string; yes: string; go: () => void }
  | { kind: 'cols'; thing: string };

export type Push = { offer: boolean; message: boolean; comment: boolean; follow: boolean; like: boolean; quiet: boolean };
type Done = 'like' | 'save' | 'follow';

type Api = {
  /** Коллекции, которые можно видеть: чужие открытые и все свои. */
  cols: Col[];
  colsOf: (who: string) => Col[];
  colOf: (thing: string) => Col | undefined;
  saveCol: (c: Omit<Col, 'id' | 'owner'> & { id?: string }) => string;
  dropCol: (id: string) => void;
  toggleIn: (col: string, thing: string) => void;
  wishesOf: (who: string) => Wish[];
  saveWish: (w: Omit<Wish, 'id' | 'owner'> & { id?: string }) => void;
  dropWish: (id: string) => void;
  pinsOf: (who: string) => Thing[];
  setPins: (ids: string[]) => void;
  interests: Cat[];
  setInterests: (list: Cat[]) => void;
  /** Интересы любого человека: мои выбранные или то, что видно по вещам. */
  taste: (who: string) => Cat[];
  trades: Trade[];
  trade: (id: string) => Trade | undefined;
  /** Я передал вещь. Обмен завершится, когда то же скажет вторая сторона. */
  handOver: (id: string) => void;
  push: Push;
  setPush: (next: Partial<Push>) => void;
  /** Действие, для которого нужен вход. После входа доделываем ровно его. */
  need: (note: string, run: () => void) => void;
  /** Сердце, сохранение, подписка: с просьбой войти, если ещё не вошёл. */
  act: (kind: Done, id: string, note: string) => void;
  sheet: Sheet | null;
  open: (s: Sheet) => void;
  close: () => void;
  /** Снимки на весь экран. */
  view: { shots: Shot[]; at: number } | null;
  look: (shots: Shot[], at: number) => void;
  unlook: () => void;
  enterAs: (as: Account) => void;
};

const Ctx = createContext<Api | null>(null);
export function useB() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useB вне BProvider');
  return s;
}

let n = 0;
const id = (k: string) => `${k}-${Date.now()}-${n++}`;
const mine = <X extends { owner: string }>(list: X[]): X[] => list.map((x) => (x.owner === 'mark' ? { ...x, owner: 'me' } : x));
const pinsMine = { ...pinned, me: pinned.mark };
const calm: Push = { offer: true, message: true, comment: true, follow: true, like: false, quiet: true };
const seeded: Record<Done, string[]> = { like: markLiked, save: markSaved, follow: markFollows };

export function BProvider({ children }: { children: ReactNode }) {
  const store = useStore();
  const [allCols, setCols] = useState<Col[]>(demoCols);
  const [allWishes, setWishes] = useState<Wish[]>(demoWishes);
  const [pins, setPinsAll] = useState<Record<string, string[]>>(pinned);
  const [interests, setInterests] = useState<Cat[]>([]);
  const [given, setGiven] = useState<string[]>([]);
  const [push, setPushAll] = useState<Push>(calm);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [view, setView] = useState<Api['view']>(null);
  const live = useRef(store);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => { live.current = store; });
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const enterAs = useCallback<Api['enterAs']>((who) => {
    const s = live.current;
    timers.current.forEach(clearTimeout);
    setGiven([]);
    setPushAll(calm);
    if (who === 'guest') { s.logout(); setCols(demoCols); setWishes(demoWishes); setPinsAll(pinned); setInterests([]); return; }
    s.enter(who);
    s.finishStart();
    setCols(who === 'home' ? mine(demoCols) : demoCols);
    setWishes(who === 'home' ? mine(demoWishes) : demoWishes);
    setPinsAll(who === 'home' ? pinsMine : pinned);
  }, []);

  const [first] = useState(entryNow);
  const [ready, setReady] = useState(!first);
  useEffect(() => {
    if (!first) return;
    const t = setTimeout(() => { if (first === 'mark') enterAs('home'); else live.current.finishStart(); setReady(true); }, 0);
    return () => clearTimeout(t);
  }, [first, enterAs]);

  const api = useMemo<Api>(() => {
    const { things, chats, deals, account } = store;
    const inside = store.telegram;
    const see = <X extends { owner: string; secret?: boolean }>(list: X[]) => list.filter((x) => x.owner === 'me' || (!x.secret && !store.blocked.includes(x.owner)));
    const visible = see(allCols);
    const close = () => setSheet(null);
    const need: Api['need'] = (note, run) => (inside ? run() : setSheet({ kind: 'gate', note, run }));
    const flip: Record<Done, (x: string) => void> = { like: store.like, save: store.save, follow: store.follow };
    const msgs: Msg[] = Object.values(chats).flatMap((c) => c.msgs);
    const stage = (d: Deal): Stage => (d.state === 'wait' ? (d.from === 'me' ? 'sent' : 'asked') : d.state === 'yes' ? (given.includes(d.id) ? 'half' : 'agreed') : d.state);
    const order: Stage[] = ['asked', 'agreed', 'half', 'sent', 'done', 'late', 'no', 'off'];
    const trades = [...deals.map((d) => ({ ...d, stage: stage(d), at: msgs.find((m) => m.deal === d.id)?.at })), ...(account === 'home' ? late.map((d) => ({ ...d, stage: 'late' as const })) : [])]
      .filter((d) => !store.blocked.includes(d.who))
      .sort((a, z) => order.indexOf(a.stage) - order.indexOf(z.stage));
    return {
      cols: visible,
      colsOf: (who) => visible.filter((c) => c.owner === who),
      colOf: (thing) => visible.find((c) => c.things.includes(thing)),
      saveCol: ({ id: old, ...c }) => {
        const key = old ?? id('k');
        setCols((all) => (old ? all.map((x) => (x.id === old ? { ...x, ...c } : x)) : [{ ...c, id: key, owner: 'me' }, ...all]));
        return key;
      },
      dropCol: (k) => setCols((all) => all.filter((x) => x.id !== k)),
      toggleIn: (k, t) => setCols((all) => all.map((x) => (x.id === k ? { ...x, things: x.things.includes(t) ? x.things.filter((y) => y !== t) : [t, ...x.things] } : x))),
      wishesOf: (who) => see(allWishes).filter((w) => w.owner === who),
      saveWish: ({ id: old, ...w }) => setWishes((all) => (old ? all.map((x) => (x.id === old ? { ...x, ...w } : x)) : [{ ...w, id: id('w'), owner: 'me' }, ...all])),
      dropWish: (k) => setWishes((all) => all.filter((x) => x.id !== k)),
      pinsOf: (who) => (pins[who] ?? []).flatMap((k) => things.find((t) => t.id === k && t.owner === who && (who === 'me' || !t.secret)) ?? []).slice(0, 4),
      setPins: (ids) => setPinsAll((all) => ({ ...all, me: ids.slice(0, 4) })),
      interests,
      setInterests,
      taste: (who) => (who === 'me' && interests.length ? interests : tasteOf(who, things)),
      trades,
      trade: (k) => trades.find((d) => d.id === k),
      handOver: (k) => {
        const d = deals.find((x) => x.id === k);
        if (!d || given.includes(k)) return;
        setGiven((l) => [...l, k]);
        // Демо: вторая сторона подтверждает сама через несколько секунд.
        timers.current.push(setTimeout(() => { live.current.finish(k); live.current.say(`${people[d.who].name}: «Получил${people[d.who].she ? 'а' : ''}». Обмен завершён`); }, 4200));
      },
      push,
      setPush: (next) => setPushAll((p) => ({ ...p, ...next })),
      need,
      act: (kind, x, note) => need(note, () => { if (inside || !seeded[kind].includes(x)) flip[kind](x); }),
      sheet,
      open: setSheet,
      close,
      view,
      look: (shots, at) => setView({ shots, at }),
      unlook: () => setView(null),
      enterAs,
    };
  }, [store, allCols, allWishes, pins, interests, given, push, sheet, view, enterAs]);

  return <Ctx.Provider value={api}>{ready ? children : null}</Ctx.Provider>;
}
