import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { Redirect, router } from 'expo-router';

import { useStore } from '@/data/store';
import { people } from '@/data/things';

import { goBack, toTab } from './go';
import { Nav } from './Nav';
import { Avatar } from './Pic';
import { useB, type Push } from './state';
import { b, PAD, r } from './theme';
import { Bar, Btn, Row, Switch, T, Tap } from './ui';

const Group = ({ title, note, children }: { title?: string; note?: string; children: ReactNode }) => (
  <View style={{ paddingHorizontal: PAD, gap: 2 }}>
    {!!title && <T kind="head" head style={{ paddingBottom: 2 }}>{title}</T>}
    {children}
    {!!note && <T kind="small" color={b.quiet} style={{ paddingTop: 10 }}>{note}</T>}
  </View>
);
const Page = ({ title, children }: { title: string; children: ReactNode }) => (
  <View style={{ flex: 1, backgroundColor: b.bg }}><Bar title={title} onBack={goBack('/b/me')} /><ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingVertical: 18, gap: 30 }}>{children}</ScrollView><Nav here="me" deep /></View>
);

const who = [['all', 'Все'], ['follows', 'Подписки'], ['none', 'Никто']] as const;

export function Settings() {
  const store = useStore();
  const { open, enterAs } = useB();
  const { me, prefs, setPrefs } = store;
  if (!store.telegram) return <Redirect href="/b/me" />;
  const leave = () => { toTab('/b'); enterAs('guest'); };
  const lists = [...store.blocked.map((id) => ({ id, text: people[id].name, note: 'Заблокирован', back: () => store.block(id) })), ...store.hidden.flatMap((id) => { const t = store.things.find((x) => x.id === id); return t ? [{ id, text: t.name, note: 'Скрыто из ленты', back: () => store.show(id) }] : []; })];
  return (
    <Page title="Настройки">
      <Group><Tap label="Изменить профиль" onPress={() => router.push('/b/edit-me')} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: r.l, backgroundColor: b.up }}><Avatar who="me" size={56} /><View style={{ flex: 1 }}><T kind="sub">{me.name || 'Твоё имя'}</T><T kind="small" color={b.quiet}>{me.nick ? `@${me.nick}` : 'Добавь ник'}</T></View><T kind="strong" color={b.quiet}>Изменить</T></Tap></Group>
      <Group title="Приватность">
        <View style={{ paddingVertical: 10, gap: 10 }}>
          <T>Кто может написать первым</T>
          <View role="radiogroup" style={{ flexDirection: 'row', gap: 8 }}>{who.map(([id, text]) => <Tap key={id} role="radio" aria-checked={prefs.write === id} label={text} onPress={() => setPrefs({ write: id })} style={{ flex: 1, minHeight: 46, borderRadius: r.m, borderWidth: 1.5, borderColor: prefs.write === id ? b.lime : b.line, backgroundColor: b.up, alignItems: 'center', justifyContent: 'center' }}><T kind="strong">{text}</T></Tap>)}</View>
          <T kind="small" color={b.quiet}>Незнакомые в любом случае сначала попадают в «Запросы»</T>
        </View>
        {lists.map((x) => <Row key={x.id} title={x.text} note={x.note} right={<Btn small kind="line" text="Вернуть" label={`Вернуть: ${x.text}`} onPress={x.back} />} />)}
      </Group>
      <Group title="Приложение">
        <Row icon="bell" title="Push-уведомления" note="Отдельно от «Активности»" go onPress={() => router.push('/b/push')} />
        <Row icon="chat" title="Написать нам" go last onPress={() => router.push({ pathname: '/b/chat/[who]', params: { who: 'thingo' } })} />
      </Group>
      <Group title="Для показа" note="Этой группы не будет в настоящем приложении">
        <Row icon="stack" title="Одна вещь, три состояния" note="Минимум, с историей и с хронологией" go onPress={() => router.push('/b/states')} />
        {store.account === 'home' ? <Row icon="user" title="Зайти новичком" note="Пустой профиль" go onPress={() => { enterAs('new'); toTab('/b/me'); store.say('Теперь ты Илья, новичок'); }} /> : <Row icon="user" title="Зайти Марком" note="Вещи, коллекции, переписки и обмены" go onPress={() => { enterAs('home'); toTab('/b/me'); store.say('Теперь ты Марк'); }} />}
        <Row icon="layout" title="Другие версии" note="Вернуться к выбору" go last onPress={() => router.dismissTo('/')} />
      </Group>
      <Group><Btn kind="line" icon="logout" text="Выйти" onPress={() => open({ kind: 'sure', title: 'Выйти?', note: 'Вещи и переписки никуда не денутся', yes: 'Выйти', go: leave })} /></Group>
    </Page>
  );
}

const rows: { id: keyof Push; title: string; note?: string }[] = [
  { id: 'offer', title: 'Предложения обмена' },
  { id: 'message', title: 'Сообщения' },
  { id: 'comment', title: 'Комментарии' },
  { id: 'follow', title: 'Новые подписчики' },
  { id: 'like', title: 'Нравится', note: 'Приходит одной строкой, не чаще раза в день' },
];
export function PushPage() {
  const { push, setPush } = useB();
  const line = (x: (typeof rows)[number], last?: boolean) => <Row key={x.id} title={x.title} note={x.note} last={last} right={<Switch label={x.title} on={push[x.id]} onPress={() => setPush({ [x.id]: !push[x.id] })} />} />;
  return (
    <Page title="Push-уведомления">
      <Group note="«Активность» показывает всё, даже если push выключен: важное предложение не потеряется. В прототипе push на телефон не приходят">{rows.map((x, k) => line(x, k === rows.length - 1))}</Group>
      <Group title="Тихие часы">{line({ id: 'quiet', title: 'С 23:00 до 9:00 без звука', note: 'Утром придёт одна сводка' }, true)}</Group>
    </Page>
  );
}
