import { View } from 'react-native';
import { router } from 'expo-router';

import { Fade } from '@/components/Fade';
import { Face } from '@/components/Photo';
import { useSheets, type MenuItem } from '@/components/Sheets';
import { Reactions } from '@/components/Social';
import { Icon, T, Tap } from '@/components/ui';
import { personOf, useStore } from '@/data/store';
import { cover, lead, type Thing } from '@/data/things';
import { shareThing } from '@/lib';
import { c, font, skinOf } from '@/theme';

/** Меню «ещё» у вещи. Здесь же тихо живёт обмен. */
export function useThingMenu() {
  const store = useStore();
  const { menu, need } = useSheets();
  return (t: Thing, more: { onSwap?: () => void; onHide?: () => void; share?: boolean } = {}) => {
    const who = personOf(t.owner);
    const own = t.owner === 'me';
    const items: MenuItem[] = [];
    if (more.share) items.push({ text: 'Поделиться', icon: 'share', go: async () => { if (await shareThing(t.id, lead(t).title, t.name)) store.say('Ссылка скопирована'); } });
    if (own) {
      items.push({ text: 'Дописать историю', icon: 'edit', go: () => router.push({ pathname: '/add', params: { thing: t.id } }) });
      items.push({ text: 'Изменить вещь', icon: 'gear', go: () => router.push({ pathname: '/edit/[id]', params: { id: t.id } }) });
      items.push({ text: 'Карточка для сторис', icon: 'image', go: () => router.push({ pathname: '/story/[id]', params: { id: t.id } }) });
    } else {
      items.push({ text: 'Написать хозяину', icon: 'chat', go: () => need(`${who.name} ответит в «Чатах»`, () => router.push({ pathname: '/chat/[who]', params: { who: t.owner, thing: t.id } })) });
      if (more.onSwap) items.push({ text: 'Предложить обмен', icon: 'swap', go: more.onSwap });
      items.push({ text: 'Скрыть из ленты', icon: 'hide', go: () => { more.onHide?.(); store.hide(t.id); store.say('Больше не покажем'); } });
    }
    menu(t.name, items);
  };
}

/**
 * Пост в ленте: вещь во всю карточку, всё остальное поверх неё.
 * Кто и когда, что за вещь, что с ней было, реакции.
 */
export function Post({ thing, h }: { thing: Thing; h: number }) {
  const open = useThingMenu();
  const store = useStore();
  const shot = cover(thing);
  const light = (shot.tone ?? thing.tone) === 'light';
  const skin = skinOf(light ? 'light' : 'dark', shot.bg);
  const who = personOf(thing.owner);
  const own = thing.owner === 'me';
  const face = own ? store.me.face : who.face;
  const s = lead(thing);
  const bg = light ? shot.bg : c.back;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 14, paddingTop: 0, gap: 12 }}>
      <Fade color={bg} stops={light ? [[1, 40], [0.86, 62], [0, 100]] : [[0.94, 0], [0.8, 34], [0.44, 68], [0, 100]]} style={{ bottom: 0, height: Math.round(h * 0.68) }} />
      <View pointerEvents="box-none" style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 4 }}>
        <View pointerEvents="box-none" style={{ flex: 1, alignItems: 'flex-start' }}>
          <Tap label={`Профиль ${who.of}`} onPress={() => (own ? router.navigate('/me') : router.push({ pathname: '/u/[who]', params: { who: thing.owner } }))} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 44 }}>
            {face && <Face shot={face} size={36} />}
            <View>
              <T color={skin.ink} style={{ fontFamily: font.medium, lineHeight: 19 }}>{who.name}</T>
              <T kind="note" color={skin.soft}>{thing.ago ?? ''}</T>
            </View>
          </Tap>
        </View>
        <Tap label="Ещё" onPress={() => open(thing, { share: true })} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="more" color={skin.ink} /></Tap>
      </View>
      <View pointerEvents="none" style={{ gap: 6, paddingHorizontal: 4, paddingBottom: 4 }}>
        <T kind="hero" head color={skin.ink} lines={2} style={{ fontSize: 28, lineHeight: 32, letterSpacing: -0.8 }}>{thing.name}</T>
        {!!s.title && <T color={skin.ink} lines={2} style={{ fontFamily: font.medium, fontSize: 17, lineHeight: 23 }}>{s.title}</T>}
        {!!s.text && <T color={skin.soft} lines={2}>{s.text}</T>}
      </View>
      <Reactions thing={thing} tone={light ? 'light' : 'mid'} />
    </View>
  );
}
