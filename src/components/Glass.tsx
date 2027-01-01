import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';

import type { Tone } from '@/theme';

const liquid = Platform.OS === 'ios' && isLiquidGlassAvailable();

const tint: Record<Tone, string> = { dark: 'rgba(255,255,255,.13)', mid: 'rgba(24,25,23,.56)', light: 'rgba(255,255,255,.5)' };
// Android без размытия: плотнее, чтобы текст читался на любом фото.
const solid: Record<Tone, string> = { dark: 'rgba(52,53,50,.9)', mid: 'rgba(36,37,34,.88)', light: 'rgba(255,253,248,.9)' };

type Props = { tone: Tone; radius: number; style?: StyleProp<ViewStyle>; children?: ReactNode };

/** Стекло: на iOS 26 системное Liquid Glass, на вебе backdrop-filter, дальше обычное размытие. */
export function Glass({ tone, radius, style, children }: Props) {
  const light = tone === 'light';
  const shadow = `0px 14px 40px rgba(0,0,0,${light ? 0.12 : 0.34})`;
  const edge = `inset 0px 1px 0px rgba(255,255,255,${light ? 1 : 0.32}), inset 0px -10px 24px rgba(255,255,255,.05)`;
  const line = { borderWidth: 1, borderColor: light ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.24)' };
  return (
    <View style={[{ borderRadius: radius, boxShadow: shadow }, style]}>
      {liquid ? (
        <GlassView style={[StyleSheet.absoluteFill, { borderRadius: radius }]} glassEffectStyle="regular" colorScheme={light ? 'light' : 'dark'} tintColor={tone === 'mid' ? 'rgba(24,25,23,.35)' : undefined} />
      ) : Platform.OS === 'web' ? (
        <View style={[StyleSheet.absoluteFill, line, { borderRadius: radius, backgroundColor: tint[tone], boxShadow: edge }, web]} />
      ) : (
        <View style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
          {Platform.OS === 'ios' && <BlurView intensity={60} tint={light ? 'light' : 'dark'} style={StyleSheet.absoluteFill} />}
          <View style={[StyleSheet.absoluteFill, line, { borderRadius: radius, backgroundColor: Platform.OS === 'ios' ? tint[tone] : solid[tone], boxShadow: edge }]} />
        </View>
      )}
      {children}
    </View>
  );
}

const web = { backdropFilter: 'blur(26px) saturate(190%)', WebkitBackdropFilter: 'blur(26px) saturate(190%)', transitionProperty: 'background-color, border-color', transitionDuration: '400ms' } as unknown as ViewStyle;
