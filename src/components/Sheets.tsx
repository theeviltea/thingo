import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Keyboard, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { ownerOf, useStore } from '@/data/store';
import { cover, type Thing } from '@/data/things';
import type { IconName } from '@/icons/icons';
import { c, font } from '@/theme';
import { useLook } from '@/theme/look';

import { CommentRow } from './CommentRow';
import { useFrame } from './Frame';
import { Glass } from './Glass';
import { Cover } from './Photo';
import { Chip, Dock, DockText, Field, Icon, Lime, Soft, T, Tap } from './ui';

export type MenuItem = { text: string; icon: IconName; go: () => void };
/** Вопрос перед тем, что нельзя вернуть. */
export type Ask = { title: string; note: string; yes: string; go: () => void };
type Sheet = { kind: 'gate'; note: string; run: () => void } | { kind: 'menu'; title: string; items: MenuItem[] } | { kind: 'talk'; id: string } | { kind: 'pick'; title: string; things: Thing[]; go: (id: string) => void } | ({ kind: 'sure' } & Ask);

type Api = {
  /** Действие, для которого нужен вход. Вошёл: выполняем сразу. Нет: просим и доделываем начатое. */
  need: (note: string, run: () => void) => void;
  menu: (title: string, items: MenuItem[]) => void;
  /** Комментарии вещи. */
  talk: (id: string) => void;
  /** Выбрать одну из вещей. */
  pick: (title: string, things: Thing[], go: (id: string) => void) => void;
  sure: (ask: Ask) => void;
};

const Ctx = createContext<Api | null>(null);
export function useSheets() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSheets вне Sheets');
  return s;
}

/** Всё, что выезжает поверх экрана. Одновременно открыто что-то одно. */
export function Sheets({ children }: { children: ReactNode }) {
  const store = useStore();
  const look = useLook();
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const inside = store.telegram;
  const need = useCallback<Api['need']>((note, run) => (inside ? run() : setSheet({ kind: 'gate', note, run })), [inside]);
  const api = useMemo<Api>(() => ({ need, menu: (title, items) => setSheet({ kind: 'menu', title, items }), talk: (id) => setSheet({ kind: 'talk', id }), pick: (title, things, go) => setSheet({ kind: 'pick', title, things, go }), sure: (ask) => setSheet({ kind: 'sure', ...ask }) }), [need]);
  const close = () => setSheet(null);
  return (
    <Ctx.Provider value={api}>
      {children}
      {sheet && <Shade onPress={close} />}
      {sheet?.kind === 'gate' && (
        <Rise>
          <Dock column>
            <Top title="Сначала познакомимся" note={sheet.note} onClose={close} />
            <Lime text="Войти через Telegram" icon="telegram" wide onPress={() => { store.login(); store.finishStart(); close(); sheet.run(); }} />
          </Dock>
        </Rise>
      )}
      {sheet?.kind === 'menu' && (
        <Rise>
          <Dock column>
            <Top title={sheet.title} onClose={close} />
            <View style={{ paddingHorizontal: 8, paddingBottom: 4 }}>
              {sheet.items.map((x) => (
                <Tap key={x.text} label={x.text} onPress={() => { close(); x.go(); }} style={{ height: 52, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                  <Icon name={x.icon} />
                  <T style={{ fontFamily: font.medium, fontSize: 17, lineHeight: 22 }}>{x.text}</T>
                </Tap>
              ))}
            </View>
          </Dock>
        </Rise>
      )}
      {sheet?.kind === 'pick' && (
        <Rise>
          <Dock column>
            <Top title={sheet.title} onClose={close} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -13 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 13 }}>
              {sheet.things.map((t) => (
                <Tap key={t.id} label={t.name} onPress={() => { close(); sheet.go(t.id); }} style={{ width: 128, gap: 8, paddingBottom: 4 }}>
                  <Cover shot={cover(t)} w={128} h={156} radius={22} alt={t.name} />
                  <T lines={2} style={{ fontFamily: font.medium, paddingHorizontal: 4 }}>{t.name}</T>
                </Tap>
              ))}
            </ScrollView>
          </Dock>
        </Rise>
      )}
      {sheet?.kind === 'sure' && (
        <Rise>
          <Dock column>
            <Top title={sheet.title} note={sheet.note} full onClose={close} />
            <Tap label={sheet.yes} onPress={() => { close(); sheet.go(); }} style={{ height: 52, borderRadius: 26, backgroundColor: look.ink, alignItems: 'center', justifyContent: 'center' }}><T kind="button" color={look.onInk}>{sheet.yes}</T></Tap>
          </Dock>
        </Rise>
      )}
      {sheet?.kind === 'talk' && <Talk key={sheet.id} id={sheet.id} onClose={close} />}
    </Ctx.Provider>
  );
}

function Top({ title, note, full, onClose }: { title: string; note?: string; full?: boolean; onClose: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <DockText title={title} note={note} full={full} />
      <Soft icon="close" label="Закрыть" onPress={onClose} />
    </View>
  );
}

/** Комментарии одной вещи. Отвечают здесь же, отдельной ветки у ответа нет. */
function Talk({ id, onClose }: { id: string; onClose: () => void }) {
  const store = useStore();
  const look = useLook();
  const { h, bottom } = useFrame();
  const [text, setText] = useState('');
  const [keys, setKeys] = useState(0);
  const list = useRef<ScrollView>(null);
  const thing = store.things.find((t) => t.id === id);
  const all = thing?.comments ?? [];
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const a = Keyboard.addListener('keyboardWillShow', (e) => setKeys(e.endCoordinates.height));
    const b = Keyboard.addListener('keyboardWillHide', () => setKeys(0));
    return () => { a.remove(); b.remove(); };
  }, []);
  if (!thing) return null;
  const own = thing.owner === 'me';
  const closed = own && store.prefs.talk === 'none';
  const ready = own ? [] : (thing.talk ?? []).filter((x) => !all.some((m) => m.text === x.q));
  const send = () => {
    if (!text.trim()) return;
    store.login();
    store.finishStart();
    store.comment(id, text.trim());
    setText('');
  };
  const tall = Math.min(h - 120, Math.round(h * 0.7)) - (keys ? 120 : 0);
  return (
    <Rise>
      <View style={{ position: 'absolute', left: 12, right: 12, bottom: keys ? keys + 10 : bottom }}>
        <Glass tone={look.tone} dense radius={39} style={{ maxHeight: tall, padding: 13, gap: 12 }}>
          <Top title={all.length ? `Комментарии, ${all.length}` : 'Комментарии'} note={thing.name} onClose={onClose} />
          <ScrollView ref={list} onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ minHeight: 200, gap: 20, paddingHorizontal: 8, paddingVertical: 8 }}>
            {all.map((m) => <CommentRow key={m.id} c={m} owner={thing.owner} />)}
            {!all.length && <T color={look.quiet} style={{ textAlign: 'center', paddingTop: 40 }}>{own ? 'Здесь появятся вопросы про твою вещь' : `Спроси у ${ownerOf(thing).of} первым`}</T>}
          </ScrollView>
          {closed && <T color={look.quiet} style={{ textAlign: 'center', paddingBottom: 12 }}>Ты закрыл комментарии в настройках</T>}
          {!closed && ready.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -13, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 13 }}>
              {ready.map((x) => <Chip key={x.q} text={x.q} on={text === x.q} onPress={() => setText(x.q)} />)}
            </ScrollView>
          )}
          {!closed && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Field label={own ? 'Ответить' : 'Спроси или скажи'} value={text} onChangeText={setText} maxLength={200} returnKeyType="send" onSubmitEditing={send} />
            <Tap label={store.telegram ? 'Отправить' : 'Войти через Telegram и отправить'} onPress={send} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.lime, alignItems: 'center', justifyContent: 'center', opacity: text.trim() ? 1 : 0.5 }}>
              <Icon name={store.telegram ? 'send' : 'telegram'} color={c.ink} size={22} />
            </Tap>
          </View>}
        </Glass>
      </View>
    </Rise>
  );
}

function Rise({ children }: { children: ReactNode }) {
  const still = useReducedMotion();
  return <Animated.View entering={FadeInDown.duration(still ? 0 : 260)} pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 12 }]}>{children}</Animated.View>;
}

function Shade({ onPress }: { onPress: () => void }) {
  return (
    <Animated.View entering={FadeIn.duration(200)} style={[StyleSheet.absoluteFill, { zIndex: 11, backgroundColor: 'rgba(11,11,10,.55)' }]}>
      <Pressable role="button" aria-label="Закрыть" onPress={onPress} style={{ flex: 1 }} />
    </Animated.View>
  );
}
