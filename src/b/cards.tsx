import { Children, type ReactNode } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { personOf, useStore } from '@/data/store';
import { cats, cover, lead, whenOf, type Cat, type Story, type Thing } from '@/data/things';
import { plural, shareThing } from '@/lib';

import { catIcon, isCaption, tasteText, type Col, type Wish } from './data';
import { toTab } from './go';
import { Avatar, Gallery, Pic, tall } from './Pic';
import { useB } from './state';
import { face, GAP, PAD, r, usePaint } from './theme';
import { Btn, Ico, Icon, T, Tap } from './ui';

export const toThing = (id: string) => () => router.push({ pathname: '/b/t/[id]', params: { id } });
export const toPerson = (who: string) => () => (who === 'me' ? toTab('/b/me') : router.push({ pathname: '/b/u/[who]', params: { who } }));
export const toCol = (id: string) => () => router.push({ pathname: '/b/k/[id]', params: { id } });
export const toCat = (cat: Cat) => () => router.push({ pathname: '/b/c/[cat]', params: { cat } });
export const toTalk = (id: string) => () => router.push({ pathname: '/b/talk/[id]', params: { id } });
export const thingsN = (n: number) => `${n} ${plural(n, 'вещь', 'вещи', 'вещей')}`;
export const nameOf = (who: string, me?: string) => (who === 'me' ? me || 'Ты' : personOf(who).name);

/** Тип карточки словом: что откроется, понятно до нажатия. */
const Tag = ({ text, color }: { text: string; color?: string }) => {
  const b = usePaint();
  return <T kind="tag" color={color ?? b.quiet}>{text}</T>;
};

/** Сердце, комментарии, сохранить, поделиться. Без подложек. */
export function Actions({ t }: { t: Thing }) {
  const store = useStore();
  const { act } = useB();
  const own = t.owner === 'me';
  const liked = store.liked.includes(t.id);
  const saved = store.saved.includes(t.id);
  const n = (t.likes ?? 0) + (liked ? 1 : 0);
  const talk = t.comments?.length ?? 0;
  const num = (v: number) => <T kind="strong" style={{ marginLeft: -6, minWidth: 22, fontVariant: ['tabular-nums'] }}>{v || ''}</T>;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: -10, marginRight: -10 }}>
      <Ico name="heart" label={`Нравится, ${n}`} on={liked} onPress={() => act('like', t.id, `${nameOf(t.owner)} увидит, что тебе нравится`)} />{num(n)}
      <Ico name="comment" label={`Комментарии, ${talk}`} onPress={toTalk(t.id)} />{num(talk)}
      <Ico name="share" label="Поделиться" onPress={async () => { if (await shareThing(t.id, lead(t).title, t.name)) store.say('Ссылка скопирована'); }} />
      <View style={{ flex: 1 }} />
      {!own && <Ico name="bookmark" label={saved ? 'Убрать из сохранённого' : 'Сохранить'} on={saved} onPress={() => { act('save', t.id, 'Сохранённое видишь только ты'); if (store.telegram) store.say(saved ? 'Убрано из сохранённого' : 'Сохранено'); }} />}
    </View>
  );
}

/** Автор: лицо, имя, категория и время. */
export function Author({ t, right }: { t: Thing; right?: ReactNode }) {
  const b = usePaint();
  const { me } = useStore();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Tap label={`Профиль: ${nameOf(t.owner)}`} onPress={toPerson(t.owner)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}>
        <Avatar who={t.owner} />
        <View style={{ flex: 1 }}><T kind="strong" lines={1}>{nameOf(t.owner, me.name)}</T><T kind="small" color={b.quiet} lines={1}>{[cats[t.cat], t.ago].filter(Boolean).join(', ')}</T></View>
      </Tap>
      {right}
    </View>
  );
}

const nth = (n: number) => `${n}-я история этой вещи`;

/** Публикация в ленте. Фото отдельно, слова под ним на плотном фоне. */
export function Post({ t, flat }: { t: Thing; /** Для показа состояний: без меню. */ flat?: boolean }) {
  const b = usePaint();
  const { w } = useFrame();
  const store = useStore();
  const { colOf, open } = useB();
  const s = lead(t);
  const inner = w - PAD * 2;
  const col = colOf(t.id);
  const shots = s.shots.length ? s.shots : [cover(t)];
  const go = toThing(t.id);
  return (
    <View style={{ paddingHorizontal: PAD, paddingTop: 14, paddingBottom: 18, gap: 10 }}>
      <Author t={t} right={!flat && t.owner !== 'me' && (
        <Ico name="more" label="Ещё" onPress={() => open({ kind: 'menu', title: t.name, items: [
          { text: 'Написать хозяину', icon: 'chat', go: () => router.push({ pathname: '/b/chat/[who]', params: { who: t.owner, thing: t.id } }) },
          { text: 'Скрыть из ленты', icon: 'hide', go: () => { store.hide(t.id); store.say('Убрали из ленты. Вернуть можно в настройках'); } },
          { text: 'Пожаловаться', icon: 'flag', go: () => store.say('Спасибо, посмотрим') },
        ] })} />
      )} />
      <Gallery shots={shots} w={inner} h={tall(shots[0], inner)} onOpen={go} name={t.name} />
      <Actions t={t} />
      <Tap label={t.name} role="link" onPress={go} style={{ gap: 5, marginTop: -4 }}>
        <T kind="head" head>{t.name}</T>
        {!!s.title && (isCaption(t) ? <T color={b.soft}>{s.title}</T> : <T kind="strong" style={{ fontSize: 16, lineHeight: 22 }}>{s.title}</T>)}
        {!!s.text && <T color={b.soft} lines={3}>{s.text}</T>}
      </Tap>
      {(t.stories.length > 1 || col) && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18 }}>
          {t.stories.length > 1 && <Link icon="clock" text={nth(t.stories.length)} onPress={go} />}
          {col && <Link icon="stack" text={col.name} onPress={toCol(col.id)} />}
        </View>
      )}
    </View>
  );
}

export function Link({ icon, text, onPress }: { icon: Parameters<typeof Icon>[0]['name']; text: string; onPress: () => void }) {
  const b = usePaint();
  return <Tap role="link" label={text} onPress={onPress} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 7, maxWidth: '100%' }}><Icon name={icon} size={18} color={b.quiet} /><T kind="small" color={b.soft} lines={1} style={{ fontFamily: face.medium, flexShrink: 1 }}>{text}</T></Tap>;
}

/** Подборка в ленте: один большой снимок и два поменьше. */
export function ColPost({ c }: { c: Col }) {
  const b = usePaint();
  const { w } = useFrame();
  return (
    <View style={{ paddingHorizontal: PAD, paddingVertical: 18 }}>
      <Tap label={`Коллекция: ${c.name}`} onPress={toCol(c.id)} style={{ borderRadius: r.l, backgroundColor: b.up, overflow: 'hidden' }}>
        <Trio c={c} h={Math.round((w - PAD * 2) * 0.58)} />
        <View style={{ padding: 14, gap: 4 }}>
          <Tag text="Коллекция" />
          <T kind="head" head>{c.name}</T>
          {!!c.text && <T color={b.soft}>{c.text}</T>}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 6 }}><Avatar who={c.owner} size={26} /><T kind="small" color={b.quiet}>{nameOf(c.owner)}, {thingsN(c.things.length)}</T></View>
        </View>
      </Tap>
    </View>
  );
}

/** Снимки коллекции в один прямоугольник: сколько есть, столько и показываем. */
export function Trio({ c, h, style }: { c: Col; h?: number; style?: object }) {
  const b = usePaint();
  const { things } = useStore();
  const shots = c.things.flatMap((id) => things.find((t) => t.id === id) ?? []).map(cover).slice(0, 3);
  if (!shots.length) return <View style={[{ height: h, backgroundColor: b.high, alignItems: 'center', justifyContent: 'center' }, style]}><Icon name="stack" size={28} color={b.quiet} /></View>;
  return (
    <View style={[{ height: h, flexDirection: 'row', gap: 2 }, style]}>
      <Pic shot={shots[0]} still radius={0} style={{ flex: 1.6 }} />
      {shots.length > 1 && <View style={{ flex: 1, gap: 2 }}>{shots.slice(1).map((s, k) => <Pic key={k} shot={s} still radius={0} style={{ flex: 1 }} />)}</View>}
    </View>
  );
}

// ---- карточки мозаики. grow: последняя в столбце дотягивается до ровного края

type Cell = { w: number; grow?: boolean };
const block = (grow?: boolean) => ({ flexGrow: grow ? 1 : 0, borderRadius: r.m, overflow: 'hidden' as const });

export function ThingCell({ t, w, grow, owner = true }: Cell & { t: Thing; owner?: boolean }) {
  const b = usePaint();
  const shot = cover(t);
  return (
    <Tap label={`Вещь: ${t.name}`} onPress={toThing(t.id)} style={[block(grow), { backgroundColor: b.up }]}>
      <Pic shot={shot} still radius={0} style={{ width: w, minHeight: tall(shot, w, 0.78, w > 300 ? 0.95 : 1.3), flexGrow: 1 }} />
      <View style={{ padding: 10, gap: 3 }}>
        <T kind="strong" style={{ fontFamily: face.bold }} lines={2}>{t.name}</T>
        {owner && <T kind="small" color={b.quiet} lines={1}>{nameOf(t.owner)}</T>}
      </View>
    </Tap>
  );
}

/** История это бумага: заголовок крупно, чернилами. */
export function StoryCell({ t, s, w, grow }: Cell & { t: Thing; s: Story }) {
  const b = usePaint();
  return (
    <Tap label={`История: ${s.title}`} onPress={() => router.push({ pathname: '/b/t/[id]', params: { id: t.id, s: s.id } })} style={[block(grow), { width: w, backgroundColor: b.paper, padding: 14, gap: 10, justifyContent: 'space-between' }]}>
      <View style={{ gap: 8 }}>
        <Tag text="История" color={b.paperQuiet} />
        <T kind="sub" color={b.onInk} style={{ fontFamily: face.black, fontSize: w > 200 ? 21 : 18, lineHeight: w > 200 ? 25 : 22 }}>{s.title}</T>
        {!!s.text && <T kind="small" color={b.paperQuiet} lines={grow ? 8 : 4}>{s.text}</T>}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Pic shot={cover(t)} still radius={r.s} style={{ width: 32, height: 32 }} /><T kind="small" color={b.onInk} lines={2} style={{ flex: 1, fontFamily: face.medium }}>{t.name}, {s.when?.match(/\d{4}/)?.[0] ?? s.year}</T></View>
    </Tap>
  );
}

export function ColCell({ c, w, grow, owner = true }: Cell & { c: Col; owner?: boolean }) {
  const b = usePaint();
  return (
    <Tap label={`Коллекция: ${c.name}`} onPress={toCol(c.id)} style={[block(grow), { backgroundColor: b.up, width: w }]}>
      <Trio c={c} style={{ minHeight: Math.round(w * 0.72), flexGrow: 1 }} />
      <View style={{ padding: 10, gap: 3 }}><Tag text="Коллекция" /><T kind="strong" style={{ fontFamily: face.bold }} lines={2}>{c.name}</T><T kind="small" color={b.quiet} lines={1}>{owner ? `${nameOf(c.owner)}, ` : ''}{thingsN(c.things.length)}</T></View>
    </Tap>
  );
}

export function PersonCell({ who, w, grow }: Cell & { who: string }) {
  const b = usePaint();
  const { things } = useStore();
  const { taste } = useB();
  const p = personOf(who);
  const n = things.filter((t) => t.owner === who && !t.secret).length;
  return (
    <Tap label={`Человек: ${p.name}`} onPress={toPerson(who)} style={[block(grow), { width: w, backgroundColor: b.up, padding: 14, gap: 10, justifyContent: 'center' }]}>
      <Avatar who={who} size={56} />
      <View style={{ gap: 2 }}><Tag text="Человек" /><T kind="sub" lines={1}>{p.name}</T><T kind="small" color={b.quiet} lines={1}>@{p.nick}</T></View>
      {!!p.bio && <T kind="small" color={b.soft} lines={3}>{p.bio}</T>}
      {n > 0 && <T kind="small" color={b.quiet}>{tasteText(taste(who))}, {thingsN(n)}</T>}
    </Tap>
  );
}

export function CatCell({ cat, n, w, grow }: Cell & { cat: Cat; n: number }) {
  const b = usePaint();
  return (
    <Tap label={`Категория: ${cats[cat]}`} onPress={toCat(cat)} style={[block(grow), { width: w, backgroundColor: b.high, padding: 14, gap: 18, justifyContent: 'space-between' }]}>
      <Icon name={catIcon(cat)} size={34} color={b.hot} />
      <View><Tag text="Категория" /><T kind="head" style={{ fontFamily: face.black }}>{cats[cat]}</T><T kind="small" color={b.quiet}>{thingsN(n)}</T></View>
    </Tap>
  );
}

export type Tile = { key: string; /** Примерная высота относительно ширины: чтобы столбцы росли ровно. */ k: number; /** Есть фото: такую карточку можно тянуть, пустоты не будет. */ photo?: boolean; draw: (w: number, grow: boolean) => ReactNode };

/**
 * Асимметричная мозаика. Ширину столбцов считаем так, чтобы они закончились на одной линии:
 * где карточки выше, там столбец уже. Остаток добирает карточка с фото.
 */
export function Mosaic({ tiles, every = 6 }: { tiles: Tile[]; every?: number }) {
  const { w } = useFrame();
  const full = w - PAD * 2 - GAP;
  const bands: Tile[][] = [];
  for (let i = 0; i < tiles.length; i += every) bands.push(tiles.slice(i, i + every));
  // Хвост из одной карточки приклеиваем к предыдущей полосе.
  if (bands.length > 1 && bands[bands.length - 1].length < 2) bands[bands.length - 2].push(...bands.pop()!);
  return (
    <View style={{ paddingHorizontal: PAD, gap: GAP }}>
      {bands.map((band, n) => {
        const cols: { list: Tile[]; h: number }[] = [{ list: [], h: 0 }, { list: [], h: 0 }];
        band.forEach((x) => { const at = cols[0].h <= cols[1].h ? 0 : 1; cols[at].list.push(x); cols[at].h += x.k + 0.05; });
        const even = cols[1].h / (cols[0].h + cols[1].h || 1);
        // Почти поровну выглядит как сетка: чуть сдвигаем, через раз в разные стороны.
        const share = Math.min(0.6, Math.max(0.4, Math.abs(even - 0.5) < 0.03 ? 0.5 + (n % 2 ? -0.05 : 0.05) : even));
        const widths = [Math.round(full * share), full - Math.round(full * share)];
        const lone = !cols[1].list.length;
        return (
          <View key={n} style={{ flexDirection: 'row', gap: GAP, alignItems: 'stretch' }}>
            {cols.map((col, at) => { const shot = col.list.findLastIndex((x) => x.photo); const last = shot < 0 ? col.list.length - 1 : shot; return lone && at ? null : (
              <View key={at} style={{ width: lone ? full + GAP : widths[at], gap: GAP }}>
                {col.list.map((x, k) => <Grow key={x.key} on={k === last}>{x.draw(lone ? full + GAP : widths[at], k === last)}</Grow>)}
              </View>
            ); })}
          </View>
        );
      })}
    </View>
  );
}
const Grow = ({ on, children }: { on: boolean; children: ReactNode }) => <View style={{ flexGrow: on ? 1 : 0 }}>{Children.only(children)}</View>;

export const thingTile = (t: Thing, owner = true): Tile => { const s = cover(t); return { key: t.id, photo: true, k: Math.min(1.3, Math.max(0.78, s.h / s.w)) + 0.32, draw: (w, grow) => <ThingCell t={t} w={w} grow={grow} owner={owner} /> }; };
export const storyTile = (t: Thing, s: Story): Tile => ({ key: s.id, k: 1.15, draw: (w, grow) => <StoryCell t={t} s={s} w={w} grow={grow} /> });
export const colTile = (c: Col, owner = true): Tile => ({ key: c.id, photo: true, k: 1.15, draw: (w, grow) => <ColCell c={c} w={w} grow={grow} owner={owner} /> });
export const personTile = (who: string): Tile => ({ key: who, k: 1.2, draw: (w, grow) => <PersonCell who={who} w={w} grow={grow} /> });
export const catTile = (cat: Cat, n: number): Tile => ({ key: cat, k: 0.85, draw: (w, grow) => <CatCell cat={cat} n={n} w={w} grow={grow} /> });

// ---- строки и ленты

export function FollowBtn({ who, grow }: { who: string; grow?: boolean }) {
  const { follows } = useStore();
  const { act } = useB();
  const on = follows.includes(who);
  return <Btn small grow={grow} on={on} kind={on ? 'line' : 'plain'} text={on ? 'В подписках' : 'Подписаться'} onPress={() => act('follow', who, `Новые вещи и истории ${personOf(who).of} появятся в «Подписках»`)} />;
}

export function PersonLine({ who, note, right }: { who: string; note?: string; right?: ReactNode }) {
  const b = usePaint();
  const { things } = useStore();
  const n = things.filter((t) => t.owner === who && !t.secret).length;
  const p = personOf(who);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68, paddingHorizontal: PAD }}>
      <Tap label={`Профиль: ${p.name}`} onPress={toPerson(who)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 }}>
        <Avatar who={who} size={48} />
        <View style={{ flex: 1 }}><T kind="strong" style={{ fontSize: 16 }} lines={1}>{p.name}</T><T kind="small" color={b.quiet} lines={1}>{note ?? (n ? `@${p.nick}, ${thingsN(n)}` : `@${p.nick}`)}</T></View>
      </Tap>
      {right ?? <FollowBtn who={who} />}
    </View>
  );
}

/** История строкой: снимок, заголовок, вещь и дата. */
export function StoryLine({ t, s, last }: { t: Thing; s: Story; last?: boolean }) {
  const b = usePaint();
  const shot = s.shots[0] ?? cover(t);
  return (
    <Tap label={`История: ${s.title}`} onPress={() => router.push({ pathname: '/b/t/[id]', params: { id: t.id, s: s.id } })} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 12, marginHorizontal: PAD, borderBottomWidth: last ? 0 : 1, borderColor: b.line }}>
      <Pic shot={shot} still radius={r.s} style={{ width: 72, height: 72 }} />
      <View style={{ flex: 1, gap: 3 }}><T kind="sub" lines={2}>{s.title || t.name}</T><T kind="small" color={b.quiet} lines={1}>{t.name}, {whenOf(s).replace(/ \d{4}$/, '').toLowerCase()}</T></View>
    </Tap>
  );
}

/** Ряд вещей поменьше: «Ещё у Даника», «Тебе близка техника». */
export function MiniRow({ list, size = 132, owner = true }: { list: Thing[]; size?: number; owner?: boolean }) {
  const b = usePaint();
  return (
    <View style={{ flexDirection: 'row', gap: GAP }}>
      {list.map((t) => (
        <Tap key={t.id} label={`Вещь: ${t.name}`} onPress={toThing(t.id)} style={{ width: size, gap: 7 }}>
          <Pic shot={cover(t)} still style={{ width: size, height: size * 1.1 }} />
          <View><T kind="strong" lines={2}>{t.name}</T>{owner && <T kind="small" color={b.quiet} lines={1}>{nameOf(t.owner)}</T>}</View>
        </Tap>
      ))}
    </View>
  );
}

/** «Ищу»: словами, без чужих фото. */
export function WishLine({ x, own, onPress, last }: { x: Wish; own?: boolean; onPress: () => void; last?: boolean }) {
  const b = usePaint();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68, paddingVertical: 10, marginHorizontal: PAD, borderBottomWidth: last ? 0 : 1, borderColor: b.line }}>
      <View style={{ width: 44, height: 44, borderRadius: r.m, backgroundColor: b.up, alignItems: 'center', justifyContent: 'center' }}><Icon name={catIcon(x.cat)} size={24} /></View>
      <View style={{ flex: 1, gap: 2 }}>
        <T kind="strong" style={{ fontSize: 16, lineHeight: 21 }}>{x.name}</T>
        {!!x.text && <T kind="small" color={b.quiet}>{x.text}</T>}
        {own && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Icon name={x.secret ? 'lock' : 'globe'} size={14} color={b.quiet} /><T kind="small" color={b.quiet}>{x.secret ? 'Видишь только ты' : 'Видят все'}</T></View>}
      </View>
      {own ? <Ico name="edit" size={22} label={`Изменить: ${x.name}`} onPress={onPress} /> : <Btn small text="Есть такая" label={`Есть такая вещь: ${x.name}`} onPress={onPress} />}
    </View>
  );
}
