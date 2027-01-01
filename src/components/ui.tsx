import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, TextInput, View, type PressableProps, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';

import { icons, type IconName } from '@/icons/icons';
import { logos } from '@/icons/logos';
import { buzz } from '@/lib';
import { c, ease, font, inkOn, softOn, type Tone } from '@/theme';
import { useLook } from '@/theme/look';

import { useFrame } from './Frame';
import { Glass } from './Glass';

const kinds = {
  hero: { fontFamily: font.semi, fontSize: 30, lineHeight: 34, letterSpacing: -0.75 },
  title: { fontFamily: font.semi, fontSize: 19, lineHeight: 23, letterSpacing: -0.19 },
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 21 },
  note: { fontFamily: font.regular, fontSize: 13, lineHeight: 17 },
  button: { fontFamily: font.semi, fontSize: 16, lineHeight: 20 },
} satisfies Record<string, TextStyle>;

export function T({ kind = 'body', color, style, lines, head, children }: { kind?: keyof typeof kinds; color?: string; style?: StyleProp<TextStyle>; lines?: number; head?: boolean; children: ReactNode }) {
  const look = useLook();
  return (
    <Text numberOfLines={lines} role={head ? 'heading' : undefined} style={[kinds[kind], { color: color ?? look.ink, userSelect: 'none' }, style]}>
      {children}
    </Text>
  );
}

/** SVG в обёртке: на вебе голый svg уходит под стекло, а в строке может сжаться. */
function Art({ xml, width, height }: { xml: string; width: number; height: number }) {
  return (
    <View aria-hidden pointerEvents="none" style={{ width, height, flexShrink: 0 }}>
      <SvgXml xml={xml} width={width} height={height} />
    </View>
  );
}

export function Icon({ name, size = 24, color, solid }: { name: IconName; size?: number; color?: string; /** Залить контур: лайк поставлен, сохранено. */ solid?: boolean }) {
  const look = useLook();
  const ink = color ?? look.ink;
  return (
    <Art
      width={size}
      height={size}
      xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"><path d="${icons[name]}" fill="${solid ? ink : 'none'}" stroke="${ink}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
    />
  );
}

/** `light`: для светлого фона. Не указан, значит по теме. */
export function Eyes({ light, wow, seek, width = 32 }: { light?: boolean; wow?: boolean; seek?: boolean; width?: number }) {
  const look = useLook();
  const on = light ?? look.light;
  return <Art xml={seek ? (on ? logos.seekLight : logos.seekDark) : wow ? (on ? logos.wowLight : logos.wowDark) : on ? logos.eyesLight : logos.eyesDark} width={width} height={(width * 100) / 140} />;
}

export function Wordmark({ light, width = 118 }: { light?: boolean; width?: number }) {
  const look = useLook();
  return <Art xml={light ?? look.light ? logos.wordLight : logos.wordDark} width={width} height={(width * 124) / 214} />;
}

/** Любое нажатие: чуть сжимается под пальцем. */
export function Tap({ label, onPress, style, fill, children, ...rest }: Omit<PressableProps, 'style' | 'children'> & { label?: string; style?: StyleProp<ViewStyle>; fill?: boolean; children?: ReactNode }) {
  const [down, setDown] = useState(false);
  return (
    <Pressable
      role="button"
      aria-label={label}
      onPressIn={() => setDown(true)}
      onPressOut={() => setDown(false)}
      onPress={(e) => {
        buzz();
        onPress?.(e);
      }}
      {...rest}
      style={fill ? StyleSheet.absoluteFill : undefined}>
      <Animated.View style={[{ transform: [{ scale: down ? 0.95 : 1 }], transitionProperty: 'transform', transitionDuration: 160, transitionTimingFunction: ease }, fill && { flex: 1 }, style]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Lime({ text, icon, onPress, wide }: { text?: string; icon?: IconName; onPress: () => void; wide?: boolean; label?: string }) {
  return (
    <Tap
      label={text}
      onPress={onPress}
      style={{ height: 52, minWidth: 52, paddingHorizontal: text ? 19 : 0, borderRadius: 26, backgroundColor: c.lime, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, width: wide ? '100%' : undefined }}>
      {icon && <Icon name={icon} color={c.ink} size={text ? 22 : 24} />}
      {text && <T kind="button" color={c.ink} lines={1}>{text}</T>}
    </Tap>
  );
}

export function Soft({ tone: asked, icon, text, label, on, pad = 16, onPress }: { tone?: Tone; icon?: IconName; text?: string; label: string; /** Уже сделано: кнопка залита. */ on?: boolean; pad?: number; onPress: () => void }) {
  const look = useLook();
  const tone = asked ?? look.tone;
  const ink = inkOn(tone);
  return (
    <Tap label={label} aria-pressed={on} onPress={onPress} style={{ height: 52, minWidth: 52, paddingHorizontal: text ? pad : 0, borderRadius: 26, backgroundColor: on ? ink : softOn(tone), alignItems: 'center', justifyContent: 'center' }}>
      {icon ? <Icon name={icon} color={on ? inkOn(tone === 'light' ? 'dark' : 'light') : ink} /> : <T color={on ? inkOn(tone === 'light' ? 'dark' : 'light') : ink} lines={1} style={{ fontFamily: font.medium }}>{text}</T>}
    </Tap>
  );
}

/** Круглая стеклянная кнопка 48 pt в верхнем углу. */
export function Round({ tone, side = 'left', label, onPress, children }: { /** Не указан, значит по теме. */ tone?: Tone; side?: 'left' | 'right'; label: string; onPress?: () => void; children: ReactNode }) {
  const { top } = useFrame();
  const look = useLook();
  return (
    <View style={{ position: 'absolute', top, [side]: 12, zIndex: 5 }}>
      <Tap label={label} onPress={onPress}>
        <Glass tone={tone ?? look.tone} radius={24} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>{children}</Glass>
      </Tap>
    </View>
  );
}

/** Стеклянная пилюля с текстом в верхнем углу. */
export function Pill({ text, onPress, tone: asked, side = 'right' }: { text: string; onPress?: () => void; tone?: Tone; side?: 'left' | 'right' }) {
  const { top } = useFrame();
  const look = useLook();
  const tone = asked ?? look.tone;
  const body = (
    <Glass tone={tone} radius={24} style={{ height: 48, paddingHorizontal: 18, justifyContent: 'center' }}>
      <T color={inkOn(tone)} style={{ fontFamily: font.medium }}>{text}</T>
    </Glass>
  );
  return <View style={{ position: 'absolute', top, [side]: 12, zIndex: 5 }}>{onPress ? <Tap label={text} onPress={onPress}>{body}</Tap> : body}</View>;
}

/** На iOS клавиатура ложится поверх экрана: поднимаем плашку сами. */
function useKeyboard() {
  const [up, setUp] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const a = Keyboard.addListener('keyboardWillShow', (e) => setUp(e.endCoordinates.height));
    const b = Keyboard.addListener('keyboardWillHide', () => setUp(0));
    return () => { a.remove(); b.remove(); };
  }, []);
  return up;
}

/** Единственная плашка интерфейса. */
export function Dock({ tone, children, column, low, onTall }: { tone?: Tone; children: ReactNode; column?: boolean; /** Сколько места занимает, когда растёт. */ onTall?: (h: number) => void; /** Меню из одних иконок: плашка ниже. */ low?: boolean }) {
  const { bottom } = useFrame();
  const look = useLook();
  const keys = useKeyboard();
  return (
    <View onLayout={onTall && ((e) => onTall(Math.round(e.nativeEvent.layout.height)))} style={{ position: 'absolute', left: 12, right: 12, bottom: keys ? keys + 10 : bottom, zIndex: 4 }}>
      <Glass tone={tone ?? look.tone} dense={column} radius={low ? 32 : 39} style={{ minHeight: low ? 64 : 78, padding: low ? 6 : 13, flexDirection: column ? 'column' : 'row', alignItems: column ? 'stretch' : 'center', gap: low ? 0 : 8 }}>{children}</Glass>
    </View>
  );
}

export function DockText({ tone, title, note, full, onNote }: { tone?: Tone; title: string; note?: string; /** Пояснение целиком: перед тем, что нельзя вернуть. */ full?: boolean; onNote?: () => void }) {
  const look = useLook();
  const ink = inkOn(tone ?? look.tone);
  return (
    <View style={{ flex: 1, minWidth: 0, paddingLeft: 8, gap: 3 }}>
      <T kind="title" color={ink} lines={2} head>{title}</T>
      {!!note && (
        <Text numberOfLines={full ? undefined : 2} onPress={onNote} role={onNote ? 'link' : undefined} style={[kinds.note, { color: ink, opacity: 0.86, userSelect: 'none', textDecorationLine: onNote ? 'underline' : 'none' }]}>{note}</Text>
      )}
    </View>
  );
}

export function Field({ label, tone: asked, style, ...rest }: TextInputProps & { label: string; tone?: Tone }) {
  const look = useLook();
  const tone = asked ?? look.tone;
  const [focus, setFocus] = useState(false);
  return (
    <TextInput
      aria-label={label}
      placeholder={label}
      placeholderTextColor={tone === 'light' ? 'rgba(24,25,23,.66)' : 'rgba(250,249,245,.74)'}
      selectionColor={c.lime}
      style={[{ flex: 1, minWidth: 0, height: 48, paddingHorizontal: 16, borderRadius: 24, backgroundColor: softOn(tone), color: inkOn(tone), fontFamily: font.regular, fontSize: 16, outlineColor: c.lime, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: -2 }, focus ? null : { outlineWidth: 0 }, style]}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
      {...rest}
    />
  );
}

/** Круг на стыке двух вещей. */
export function Seam({ y, size = 64, children }: { y: number; size?: number; children: ReactNode }) {
  const { w } = useFrame();
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: (w - size) / 2, top: y - size / 2, zIndex: 3 }}>
      <Glass tone="mid" radius={size / 2} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>{children}</Glass>
    </View>
  );
}

/** Переключатель. Включён: залит цветом текста, лайм оставляем главной кнопке. */
export function Switch({ on, label, onChange, ink: asked }: { on: boolean; label: string; onChange: (v: boolean) => void; ink?: string }) {
  const look = useLook();
  const ink = asked ?? look.ink;
  return (
    <Pressable role="switch" aria-checked={on} aria-label={label} onPress={() => { buzz(); onChange(!on); }} hitSlop={8} style={{ width: 56, height: 34 }}>
      <Animated.View style={{ flex: 1, borderRadius: 17, borderWidth: 1.5, borderColor: ink, backgroundColor: on ? ink : 'rgba(128,128,122,.25)', transitionProperty: 'backgroundColor', transitionDuration: 200 }}>
        <Animated.View style={{ position: 'absolute', top: 3, left: on ? 25 : 3, width: 25, height: 25, borderRadius: 13, backgroundColor: on ? (ink === c.paper ? c.ink : c.paper) : ink, transitionProperty: 'left', transitionDuration: 220, transitionTimingFunction: ease }} />
      </Animated.View>
    </Pressable>
  );
}

export function Count({ n, style }: { n: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View
      pointerEvents="none"
      aria-label={`Новое: ${n}`}
      style={[{ minWidth: 24, height: 24, paddingHorizontal: 7, borderRadius: 12, backgroundColor: c.lime, alignItems: 'center', justifyContent: 'center', animationName: { from: { transform: [{ scale: 0 }] }, '60%': { transform: [{ scale: 1.25 }] }, to: { transform: [{ scale: 1 }] } }, animationDuration: 420 }, style]}>
      <Text style={{ fontFamily: font.semi, fontSize: 13, lineHeight: 17, color: c.ink }}>{n}</Text>
    </Animated.View>
  );
}

/** Пилюля-переключатель: категории в поиске и при добавлении вещи. */
export function Chip({ text, on, onPress, children }: { text: string; on: boolean; onPress: () => void; children?: ReactNode }) {
  const look = useLook();
  return (
    <Tap label={text} aria-selected={on} onPress={onPress}>
      <Glass tone={look.tone} flat radius={22} style={{ height: 44, paddingLeft: children ? 5 : 17, paddingRight: 17, flexDirection: 'row', alignItems: 'center', gap: 9 }}>
        {on && <View style={[StyleSheet.absoluteFill, { borderRadius: 22, backgroundColor: look.ink }]} />}
        {children}
        <T color={on ? look.onInk : look.ink} style={{ fontFamily: font.medium }}>{text}</T>
      </Glass>
    </Tap>
  );
}
