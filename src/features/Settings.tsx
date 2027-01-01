import { View } from 'react-native';
import { Redirect, router } from 'expo-router';

import { useFrame } from '@/components/Frame';
import { Nav } from '@/components/Nav';
import { Cover } from '@/components/Photo';
import { Choice, Flip, Group, Row, Screen } from '@/components/Rows';
import { useSheets } from '@/components/Sheets';
import { Avatar } from '@/components/Social';
import { Eyes, Icon, T, Tap, Wordmark } from '@/components/ui';
import { ownerOf, personOf, useStore } from '@/data/store';
import { cover } from '@/data/things';
import { font } from '@/theme';
import { modes, useLook, useMode } from '@/theme/look';

export type Page = 'push' | 'privacy' | 'view' | 'hidden' | 'blocked' | 'about';

const back = (to: '/me' | '/settings') => () => (router.canGoBack() ? router.back() : router.replace(to));
const go = (page: Page) => () => router.push({ pathname: '/settings/[page]', params: { page } });
const nav = <Nav here="me" onTop={() => router.navigate('/me')} />;

const who = { all: 'Все', follows: 'Подписки', fans: 'Подписчики', none: 'Никто' } as const;

/** Настройки: каждая строка что-то меняет в приложении, для красоты ничего нет. */
export function Settings() {
  const look = useLook();
  const store = useStore();
  const { sure } = useSheets();
  const { mode, setMode } = useMode();
  const { w } = useFrame();
  const { me, prefs } = store;
  if (!store.telegram) return <Redirect href="/me" />;
  const on = [prefs.like, prefs.comment, prefs.follow, prefs.message, prefs.offer].filter(Boolean).length;
  const leave = () => { store.logout(); router.dismissAll?.(); router.replace('/start'); };
  return (
    <Screen title="Настройки" onBack={back('/me')} bottom={nav}>
      <Tap label="Изменить профиль" onPress={() => router.push('/edit-me')} style={{ marginHorizontal: 12, borderRadius: 28, backgroundColor: look.cell, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Avatar who="me" size={64} />
        <View style={{ flex: 1, gap: 2 }}>
          <T kind="title" lines={1}>{me.name || 'Твоё имя'}</T>
          <T color={look.quiet} lines={1}>{[me.nick && `@${me.nick}`, me.city].filter(Boolean).join(', ') || 'Добавь ник и город'}</T>
        </View>
        <Icon name="edit" size={22} color={look.quiet} />
      </Tap>

      <Group note={mode === 'auto' ? 'Как сейчас на телефоне' : undefined}>
        <Choice icon="theme" title="Тема" width={w - 24 - 32} items={modes} on={mode} onPick={setMode} />
      </Group>

      <Group>
        <Row icon="bell" title="Уведомления" value={on === 5 ? 'Все' : on ? `${on} из 5` : 'Выключены'} onPress={go('push')} />
        <Row icon="lock" title="Приватность" value={prefs.write === 'all' ? undefined : `Пишут: ${who[prefs.write].toLowerCase()}`} onPress={go('privacy')} />
        <Row icon="text" title="Видео и текст" onPress={go('view')} />
      </Group>

      <Group>
        <Row icon="hide" title="Скрытое из ленты" value={store.hidden.length ? String(store.hidden.length) : 'Пусто'} onPress={go('hidden')} />
        <Row icon="block" title="Чёрный список" value={store.blocked.length ? String(store.blocked.length) : 'Пусто'} onPress={go('blocked')} />
      </Group>

      <Group>
        <Row icon="help" title="Написать нам" onPress={() => router.push({ pathname: '/chat/[who]', params: { who: 'thingo' } })} />
        <Row title="О THINGO" onPress={go('about')}><Eyes width={24} /></Row>
      </Group>

      <Group title="Для показа" note="Этой группы не будет в настоящем приложении. Она нужна, чтобы посмотреть оба состояния и другие версии">
        {store.account === 'home'
          ? <Row icon="user" title="Зайти новичком" note="Пустой профиль, первые вещи и первые подписчики" quiet onPress={() => { store.enter('new'); router.navigate('/me'); store.say('Теперь ты Илья, новичок'); }} />
          : <Row icon="user" title="Зайти в обжитой профиль" note="Вещи, переписки и обмены на ходу" quiet onPress={() => { store.enter('home'); router.navigate('/me'); store.say('Теперь ты Марк'); }} />}
        <Row icon="grid" title="Другие версии" note="Вернуться к выбору" quiet onPress={() => router.dismissTo('/')} />
      </Group>

      <Group>
        <Row icon="logout" title="Выйти" quiet onPress={() => sure({ title: 'Выйти?', note: 'Вещи и переписки никуда не денутся', yes: 'Выйти', go: leave })} />
        <Row icon="trash" title="Удалить аккаунт" quiet onPress={() => sure({ title: 'Удалить аккаунт?', note: 'Пропадут вещи, истории и переписки. Вернуть не получится. То, что уже уехало к другим, останется у них', yes: 'Удалить навсегда', go: leave })} />
      </Group>
    </Screen>
  );
}

export function SettingsPage({ page }: { page: Page }) {
  const look = useLook();
  const store = useStore();
  const { w } = useFrame();
  const { prefs, setPrefs } = store;
  const wide = w - 24 - 32;
  const titles: Record<Page, string> = { push: 'Уведомления', privacy: 'Приватность', view: 'Видео и текст', hidden: 'Скрытое', blocked: 'Чёрный список', about: 'О THINGO' };
  if (!store.telegram || !titles[page]) return <Redirect href="/me" />;
  return (
    <Screen title={titles[page]} onBack={back('/settings')} bottom={nav}>
      {page === 'push' && (
        <>
          <Group title="О вещах">
            <Flip icon="heart" title="Нравится" on={prefs.like} onChange={(like) => setPrefs({ like })} />
            <Flip icon="comment" title="Комментарии" on={prefs.comment} onChange={(comment) => setPrefs({ comment })} />
            <Flip icon="swap" title="Предложения обмена" on={prefs.offer} onChange={(offer) => setPrefs({ offer })} />
          </Group>
          <Group title="О людях" note="Выключенное не попадает под колокольчик и не считается в меню">
            <Flip icon="user" title="Новые подписчики" on={prefs.follow} onChange={(follow) => setPrefs({ follow })} />
            <Flip icon="chat" title="Сообщения" on={prefs.message} onChange={(message) => setPrefs({ message })} />
          </Group>
          <Group note="Всё придёт утром одной строкой">
            <Flip icon="moon" title="Тишина ночью" note="С 23:00 до 9:00" on={prefs.night} onChange={(night) => setPrefs({ night })} />
          </Group>
        </>
      )}

      {page === 'privacy' && (
        <>
          <Group note={{ all: 'Незнакомые сначала попадают в «Запросы»', follows: 'Остальные увидят, что переписка закрыта', none: 'Старые переписки останутся' }[prefs.write]}>
            <Choice icon="chat" title="Кто может написать" width={wide} on={prefs.write} onPick={(write) => setPrefs({ write })} items={[{ id: 'all', text: who.all }, { id: 'follows', text: who.follows }, { id: 'none', text: who.none }]} />
          </Group>
          <Group note={prefs.talk === 'none' ? 'Под твоими вещами поле для комментария пропадёт' : undefined}>
            <Choice icon="comment" title="Кто комментирует мои вещи" width={wide} on={prefs.talk} onPick={(talk) => setPrefs({ talk })} items={[{ id: 'all', text: who.all }, { id: 'fans', text: who.fans }, { id: 'none', text: who.none }]} />
          </Group>
          <Group note="Вещь, которую видишь только ты, включается в её собственных настройках">
            <Row icon="eye" title="Мои закрытые вещи" value={String(store.mine.filter((t) => t.secret).length)} onPress={() => router.navigate('/me')} />
          </Group>
        </>
      )}

      {page === 'view' && (
        <>
          <Group note="Без звука в любом случае. Выключишь, и в ленте будет кадр, а видео пойдёт на странице вещи">
            <Flip icon="film" title="Видео играет само" on={prefs.video} onChange={(video) => setPrefs({ video })} />
          </Group>
          <Group>
            <Flip icon="text" title="Крупный текст историй" on={prefs.big} onChange={(big) => setPrefs({ big })} />
            <View style={{ paddingHorizontal: 16, paddingBottom: 14, paddingTop: 4 }}>
              <T color={look.soft} style={prefs.big ? { fontSize: 20, lineHeight: 29 } : { fontSize: 17, lineHeight: 25 }}>Тропа показывала в одну сторону, телефон в другую. Вышел по солнцу и пошёл за часами.</T>
            </View>
          </Group>
        </>
      )}

      {page === 'hidden' && (store.hidden.length ? (
        <Group>
          {store.hidden.flatMap((id) => store.things.find((t) => t.id === id) ?? []).map((t) => (
            <Row key={t.id} title={t.name} note={`У ${ownerOf(t).of}`} value="Вернуть" quiet onPress={() => { store.show(t.id); store.say('Снова в ленте'); }}><Cover shot={cover(t)} w={44} h={52} radius={14} /></Row>
          ))}
        </Group>
      ) : <Nothing title="Ничего не скрыто" text="Вещь можно убрать из ленты через три точки" />)}

      {page === 'blocked' && (store.blocked.length ? (
        <Group>
          {store.blocked.map((id) => <Row key={id} title={personOf(id).name} note={`@${personOf(id).nick}`} value="Вернуть" quiet onPress={() => { store.block(id); store.say('Снова на связи'); }}><Avatar who={id} size={44} /></Row>)}
        </Group>
      ) : <Nothing title="Здесь никого" text="И хорошо" />)}

      {page === 'about' && (
        <View style={{ alignItems: 'center', gap: 22, paddingTop: 40, paddingHorizontal: 36 }}>
          <Wordmark width={168} />
          <T style={{ textAlign: 'center', fontSize: 17, lineHeight: 25 }}>Место, где люди показывают вещи и рассказывают, что с ними было</T>
          <T kind="note" color={look.quiet} style={{ textAlign: 'center' }}>{'Прототип, версия 0.3\nЧасы в демо: 3D-модель Eric Chadwick, Darmstadt Graphics Group, CC BY 4.0'}</T>
        </View>
      )}
    </Screen>
  );
}

function Nothing({ title, text }: { title: string; text: string }) {
  const look = useLook();
  return (
    <View style={{ paddingTop: 120, paddingHorizontal: 40, gap: 6 }}>
      <T kind="title" style={{ textAlign: 'center', fontSize: 22, lineHeight: 27 }}>{title}</T>
      <T color={look.quiet} style={{ textAlign: 'center', fontFamily: font.regular }}>{text}</T>
    </View>
  );
}
