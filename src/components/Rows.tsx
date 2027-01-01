import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import type { IconName } from '@/icons/icons';
import { font } from '@/theme';
import { useLook } from '@/theme/look';

import { Fade } from './Fade';
import { useFrame } from './Frame';
import { Segment } from './Segment';
import { Icon, Round, Switch, T, Tap } from './ui';

/** Экран-список без фото: заголовок по центру, слева назад. */
export function Screen({ title, onBack, right, bottom, children }: { title: string; onBack: () => void; right?: ReactNode; /** Плашка или кнопка поверх низа. */ bottom?: ReactNode; children: ReactNode }) {
  const { w, h, top } = useFrame();
  const look = useLook();
  return (
    <View style={{ width: w, height: h, backgroundColor: look.back, overflow: 'hidden' }}>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets showsVerticalScrollIndicator={false} contentContainerStyle={{ minHeight: h, paddingTop: top + 72, paddingBottom: 130, gap: 26 }}>{children}</ScrollView>
      <Heading text={title} />
      <Round label="Назад" onPress={onBack}><Icon name="back" /></Round>
      {right}
      {bottom}
    </View>
  );
}

/** Заголовок экрана без фото: слово по центру, под ним список уходит в фон. */
export function Heading({ text }: { text: string }) {
  const { top } = useFrame();
  const look = useLook();
  return (
    <>
      <Fade color={look.back} to="bottom" stops={[[1, 62], [0, 100]]} style={{ top: 0, height: top + 84, zIndex: 3 }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 76, right: 76, top, height: 48, zIndex: 5, alignItems: 'center', justifyContent: 'center' }}><T kind="title" head lines={1}>{text}</T></View>
    </>
  );
}

/** Группа строк на одной подложке. */
export function Group({ title, note, children }: { title?: string; /** Пояснение под группой. */ note?: string; children: ReactNode }) {
  const look = useLook();
  return (
    <View style={{ gap: 10 }}>
      {title && <T color={look.quiet} style={{ paddingHorizontal: 28, fontFamily: font.medium }}>{title}</T>}
      <View style={{ marginHorizontal: 12, borderRadius: 28, backgroundColor: look.cell, paddingVertical: 6 }}>{children}</View>
      {note && <T kind="note" color={look.quiet} style={{ paddingHorizontal: 28 }}>{note}</T>}
    </View>
  );
}

const Note = ({ text }: { text: string }) => <T kind="note" color={useLook().quiet}>{text}</T>;

type Base = { icon?: IconName; title: string; note?: string };

const Body = ({ icon, title, note }: Base) => (
  <>
    {icon && <Icon name={icon} />}
    <View style={{ flex: 1, gap: 2 }}>
      <T style={{ fontFamily: font.medium, fontSize: 16, lineHeight: 21 }}>{title}</T>
      {!!note && <Note text={note} />}
    </View>
  </>
);
const line = { minHeight: 56, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 14 } as const;

/** Строка, которая куда-то ведёт или что-то делает. */
export function Row({ value, quiet, onPress, children, ...rest }: Base & { value?: string; /** Без стрелки: это действие, а не переход. */ quiet?: boolean; onPress: () => void; children?: ReactNode }) {
  const look = useLook();
  return (
    <Tap label={value ? `${rest.title}, ${value}` : rest.title} onPress={onPress} style={line}>
      {children}
      <Body {...rest} />
      {!!value && <T color={look.quiet}>{value}</T>}
      {!quiet && <Icon name="chevron" size={20} color={look.quiet} />}
    </Tap>
  );
}

/** Строка с переключателем. */
export function Flip({ on, onChange, ...rest }: Base & { on: boolean; onChange: (v: boolean) => void }) {
  return <View style={line}><Body {...rest} /><Switch on={on} label={rest.title} onChange={onChange} /></View>;
}

/** Выбор одного из двух или трёх, прямо в строке. */
export function Choice<K extends string>({ items, on, onPick, width, ...rest }: Base & { items: { id: K; text: string }[]; on: K; onPick: (k: K) => void; width: number }) {
  const look = useLook();
  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Body {...rest} /></View>
      <Segment items={items} on={on} onPick={onPick} width={width} tone={look.light ? 'light' : 'dark'} flat />
    </View>
  );
}
