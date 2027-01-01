import { useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type PressableProps, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { useFrame } from '@/components/Frame';
import { Eyes, Icon, Wordmark } from '@/components/ui';
import type { IconName } from '@/icons/icons';
import { logos } from '@/icons/logos';
import { buzz } from '@/lib';
import { useMode } from '@/theme/look';

import { face, kinds, PAD, r, usePaint } from './theme';

export { Eyes, Icon, Wordmark };

export function T({ kind = 'body', color, lines, head, style, children, onPress }: { kind?: keyof typeof kinds; color?: string; lines?: number; head?: boolean; style?: StyleProp<TextStyle>; children: ReactNode; onPress?: () => void }) {
  const b = usePaint();
  return <Text numberOfLines={lines} role={head ? 'heading' : undefined} onPress={onPress} style={[kinds[kind], { color: color ?? b.ink }, style]}>{children}</Text>;
}

/** Любое нажатие: поверхность темнеет, ничего не пружинит. */
export function Tap({ label, onPress, style, children, role = 'button', ...rest }: Omit<PressableProps, 'style' | 'children'> & { label?: string; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return (
    <Pressable role={role} aria-label={label} onPress={(e) => { buzz(); onPress?.(e); }} {...rest} style={({ pressed }) => [style, pressed && { opacity: 0.65 }]}>
      {children}
    </Pressable>
  );
}

/** Кнопка: прямоугольник 48. main лаймовая, одна на экран; plain плотная серая; line с обводкой. */
export function Btn({ text, icon, kind = 'plain', on, grow, small, label, onPress }: { text?: string; icon?: IconName; kind?: 'main' | 'plain' | 'line'; /** Уже сделано. */ on?: boolean; grow?: boolean; small?: boolean; label?: string; onPress: () => void }) {
  const b = usePaint();
  const ink = kind === 'main' ? b.dark : b.ink;
  return (
    <Tap label={label ?? text} aria-pressed={on} onPress={onPress} style={{ minHeight: small ? 44 : 48, minWidth: small ? 44 : 48, flex: grow ? 1 : undefined, paddingHorizontal: text ? 16 : 0, paddingVertical: 8, borderRadius: r.m, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: kind === 'main' ? b.lime : kind === 'plain' ? b.high : 'transparent', borderWidth: kind === 'line' ? 1.5 : 0, borderColor: b.line }}>
      {icon && <Icon name={icon} size={22} color={ink} />}
      {text && <T kind="strong" color={ink} style={{ textAlign: 'center', flexShrink: 1 }}>{text}</T>}
    </Tap>
  );
}

/** Иконка без подложки, цель нажатия 44. */
export function Ico({ name, label, on, size = 24, color, onPress, children }: { name: IconName; label: string; on?: boolean; size?: number; color?: string; onPress: () => void; children?: ReactNode }) {
  const b = usePaint();
  return (
    <Tap label={label} aria-pressed={on} onPress={onPress} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} size={size} color={on ? b.hot : color} solid={on} />
      {children}
    </Tap>
  );
}

/** Прямоугольный фильтр. Выбранный залит бумагой. */
export function Chip({ text, icon, on, onPress }: { text: string; icon?: IconName; on?: boolean; onPress: () => void }) {
  const b = usePaint();
  return (
    <Tap label={text} aria-pressed={on} onPress={onPress} style={{ height: 44, paddingHorizontal: 14, borderRadius: r.m, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: on ? b.ink : b.up, borderWidth: 1, borderColor: on ? b.ink : b.line }}>
      {icon && <Icon name={icon} size={20} color={on ? b.onInk : b.ink} />}
      <T kind="strong" color={on ? b.onInk : b.ink} lines={1}>{text}</T>
    </Tap>
  );
}

export function Strip({ children, gap = 8, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={[{ flexGrow: 0 }, style]} contentContainerStyle={{ paddingHorizontal: PAD, gap }}>{children}</ScrollView>;
}

/** Мазок маркером. Единственное украшение интерфейса: под выбранной вкладкой и у года. */
export function Stroke({ width, height = 6, color }: { width?: number | `${number}%`; height?: number; color?: string }) {
  const b = usePaint();
  return (
    <View aria-hidden pointerEvents="none" style={{ width: width ?? '100%', height }}>
      <SvgXml width="100%" height="100%" xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 8" preserveAspectRatio="none"><path d="M1.2 3.9C17 1.9 39 1.2 61 1.8C77 2.2 90 1.7 98.6 .9C99.7 2.6 99.3 4.6 97.4 5C81 5.9 60 5.2 41 5.9C25 6.5 11 7.3 2.2 7.5C.5 6.7 .2 5 1.2 3.9Z" fill="${color ?? b.lime}"/></svg>`} />
    </View>
  );
}

/** Три штриха вокруг знака: только в момент, когда что-то получилось. */
export function Rays({ flip, color }: { flip?: boolean; color?: string }) {
  const b = usePaint();
  return (
    <View aria-hidden style={{ width: 64, height: 30, transform: [{ scaleY: flip ? -1 : 1 }] }}>
      <SvgXml width={64} height={30} xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 30" fill="none"><path d="M6 13L16 27M32 3L32 24M58 13L48 27" stroke="${color ?? b.hot}" stroke-width="5" stroke-linecap="round"/></svg>`} />
    </View>
  );
}

export function WordWow({ width = 200 }: { width?: number }) {
  const { light } = useMode();
  return <View aria-hidden style={{ width, height: (width * 124) / 214 }}><SvgXml xml={light ? logos.wordWowLight : logos.wordWow} width={width} height={(width * 124) / 214} /></View>;
}

/** Текстовые вкладки с мазком под выбранной. Без капсул. */
export function Tabs<K extends string>({ items, at, onPick, big }: { items: { id: K; text: string; n?: number }[]; at: K; onPick: (id: K) => void; big?: boolean }) {
  const b = usePaint();
  return (
    <View role="tablist" style={{ borderBottomWidth: 1, borderColor: b.line }}>
      <Strip gap={big ? 22 : 20}>
        {items.map((x) => {
          const on = x.id === at;
          return (
            <Tap key={x.id} role="tab" aria-selected={on} label={x.n === undefined ? x.text : `${x.text}, ${x.n}`} onPress={() => onPick(x.id)} style={{ height: 46, justifyContent: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
                <Text style={[big ? kinds.head : kinds.sub, { fontSize: big ? 19 : 16, color: on ? b.ink : b.quiet, fontFamily: on ? face.bold : face.semi }]}>{x.text}</Text>
                {x.n !== undefined && <T kind="small" color={b.quiet}>{x.n}</T>}
              </View>
              {on && <View style={{ position: 'absolute', left: 0, right: 0, bottom: -1 }}><Stroke height={6} /></View>}
            </Tap>
          );
        })}
      </Strip>
    </View>
  );
}

export const Line = ({ inset = 0 }: { inset?: number }) => {
  const b = usePaint();
  return <View style={{ height: 1, backgroundColor: b.line, marginHorizontal: inset }} />;
};

/** Шапка вложенного экрана: назад, название, действия. */
export function Bar({ title, onBack, close, right, plain }: { title?: string; onBack?: () => void; close?: boolean; right?: ReactNode; plain?: boolean }) {
  const b = usePaint();
  const { top } = useFrame();
  return (
    <View style={{ paddingTop: top, backgroundColor: b.bg, borderBottomWidth: plain ? 0 : 1, borderColor: b.line }}>
      <View style={{ height: 50, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 }}>
        <View style={{ minWidth: 44, zIndex: 1 }}>{onBack && <Ico name={close ? 'close' : 'back'} label={close ? 'Закрыть' : 'Назад'} onPress={onBack} />}</View>
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 96 }]}>{!!title && <T kind="sub" head lines={1}>{title}</T>}</View>
        <View style={{ flex: 1 }} />
        <View style={{ flexDirection: 'row' }}>{right}</View>
      </View>
    </View>
  );
}

const bare: TextStyle = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : {};
export function Field({ label, hint, note, many, before, value, ...rest }: TextInputProps & { label: string; hint?: string; /** Пояснение под полем. */ note?: string; many?: boolean; before?: string; value: string }) {
  const b = usePaint();
  const [on, setOn] = useState(false);
  return (
    <View style={{ gap: 7 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T kind="strong">{label}</T>{!!hint && <T kind="small" color={b.quiet}>{hint}</T>}</View>
      <View style={{ flexDirection: 'row', borderRadius: r.m, borderWidth: 1.5, borderColor: on ? b.hot : b.line, backgroundColor: b.up, paddingHorizontal: 14, minHeight: 50 }}>
        {!!before && <T color={b.quiet} style={{ paddingTop: 12 }}>{before}</T>}
        <TextInput aria-label={label} value={value} multiline={many} placeholderTextColor={b.quiet} onFocus={() => setOn(true)} onBlur={() => setOn(false)} {...rest} style={[kinds.body, bare, { flex: 1, minWidth: 0, color: b.ink, paddingVertical: 12, minHeight: many ? 96 : undefined, textAlignVertical: many ? 'top' : 'center' }]} />
      </View>
      {!!note && <T kind="small" color={b.quiet}>{note}</T>}
    </View>
  );
}

export function SearchBox({ value, onChange, hint, auto }: { value: string; onChange: (v: string) => void; hint: string; auto?: boolean }) {
  const b = usePaint();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, borderRadius: r.m, backgroundColor: b.up, borderWidth: 1, borderColor: b.line, paddingLeft: 14 }}>
      <Icon name="search" size={22} color={b.quiet} />
      <TextInput aria-label={hint} placeholder={hint} placeholderTextColor={b.quiet} value={value} onChangeText={onChange} autoFocus={auto} returnKeyType="search" autoCorrect={false} style={[kinds.body, bare, { flex: 1, minWidth: 0, color: b.ink, paddingVertical: 0, height: 46 }]} />
      {!!value && <Ico name="close" size={20} label="Очистить" onPress={() => onChange('')} />}
    </View>
  );
}

export function Switch({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  const b = usePaint();
  return (
    <Tap role="switch" label={label} aria-checked={on} onPress={onPress} style={{ width: 52, height: 44, justifyContent: 'center' }}>
      <View style={{ width: 52, height: 30, borderRadius: 9, padding: 3, backgroundColor: on ? b.lime : b.high, borderWidth: 1, borderColor: on ? b.hot : b.line, alignItems: on ? 'flex-end' : 'flex-start' }}><View style={{ width: 22, height: 22, borderRadius: 6, backgroundColor: on ? b.dark : b.ink }} /></View>
    </Tap>
  );
}

/** Строка: иконка, текст, пояснение, справа что угодно. */
export function Row({ icon, left, title, note, right, go, onPress, last }: { icon?: IconName; left?: ReactNode; title: string; note?: string; right?: ReactNode; /** Ведёт дальше: стрелка. */ go?: boolean; onPress?: () => void; last?: boolean }) {
  const b = usePaint();
  const inner = (
    <>
      {left ?? (icon && <Icon name={icon} size={24} />)}
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}><T kind="strong" style={{ fontSize: 16, lineHeight: 21 }}>{title}</T>{!!note && <T kind="small" color={b.quiet}>{note}</T>}</View>
      {right}
      {go && <Icon name="chevron" size={20} color={b.quiet} />}
    </>
  );
  const style: ViewStyle = { minHeight: 56, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: last ? 0 : 1, borderColor: b.line };
  return onPress ? <Tap label={title} onPress={onPress} style={style}>{inner}</Tap> : <View style={style}>{inner}</View>;
}

/** Заголовок блока внутри экрана и тихое «Все» справа. */
export function Head({ text, n, more, onMore }: { text: string; n?: number; more?: string; onMore?: () => void }) {
  const b = usePaint();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD, minHeight: 44 }}>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 8 }}><T kind="head" head>{text}</T>{n !== undefined && <T kind="small" color={b.quiet}>{n}</T>}</View>
      {onMore && <Tap label={`${text}: ${more ?? 'все'}`} onPress={onMore} style={{ minHeight: 44, justifyContent: 'center', paddingLeft: 12 }}><T kind="strong" color={b.quiet}>{more ?? 'Все'}</T></Tap>}
    </View>
  );
}

/** Пусто: что здесь будет и одна кнопка, чтобы это случилось. */
export function Empty({ title, text, button, onPress }: { title: string; text: string; button?: string; onPress?: () => void }) {
  const b = usePaint();
  return (
    <View style={{ paddingHorizontal: 32, paddingVertical: 48, alignItems: 'center', gap: 12 }}>
      <Eyes seek width={64} />
      <T kind="head" head style={{ textAlign: 'center' }}>{title}</T>
      <T color={b.quiet} style={{ textAlign: 'center' }}>{text}</T>
      {button && onPress && <View style={{ paddingTop: 6 }}><Btn text={button} onPress={onPress} /></View>}
    </View>
  );
}

export function Badge({ n, style }: { n: number; style?: StyleProp<ViewStyle> }) {
  const b = usePaint();
  return <View style={[{ minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 6, backgroundColor: b.lime, alignItems: 'center', justifyContent: 'center' }, style]}><T kind="tag" color={b.dark} style={{ fontFamily: face.bold }}>{n}</T></View>;
}
