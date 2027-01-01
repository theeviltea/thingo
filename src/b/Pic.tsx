import { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useFrame } from '@/components/Frame';
import { personOf, useStore } from '@/data/store';
import type { Shot } from '@/data/things';
import { clamp } from '@/lib';

import { useB } from './state';
import { r, usePaint } from './theme';
import { Ico, Icon, T, Tap } from './ui';

const videoSource = ({ src }: Shot) => (typeof src === 'object' ? (src.uri ?? null) : (src as number | string));

/** Видео без звука, само. Пока грузится, виден кадр. */
function Clip({ shot, fit }: { shot: Shot; fit: 'cover' | 'contain' }) {
  const still = useReducedMotion();
  const player = useVideoPlayer(videoSource(shot), (p) => { p.loop = true; p.muted = true; });
  useEffect(() => { if (still) player.pause(); else player.play(); }, [still, player]);
  return (
    <>
      {shot.poster && <Image source={shot.poster} contentFit={fit} style={StyleSheet.absoluteFill} />}
      {!(still && shot.poster) && <VideoView player={player} nativeControls={false} playsInline contentFit={fit} style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} />}
    </>
  );
}

/** Снимок закрывает рамку. Центр кадра держим на самой вещи, чтобы её не отрезало. */
export function Pic({ shot, style, radius = r.m, alt, whole, still }: { shot: Shot; style?: StyleProp<ViewStyle>; radius?: number; alt?: string; /** Целиком, без обрезки. */ whole?: boolean; /** Мелкая картинка: видео показываем кадром. */ still?: boolean }) {
  const f = shot.tile ?? shot.half ?? shot.full;
  const pos = f ? { left: `${Math.round((f.cx / shot.w) * 100)}%` as const, top: `${Math.round((f.cy / shot.h) * 100)}%` as const } : 'center';
  return (
    <View style={[{ borderRadius: radius, overflow: 'hidden', backgroundColor: shot.bg }, style]}>
      {shot.video && !still ? <Clip shot={shot} fit={whole ? 'contain' : 'cover'} /> : <Image source={shot.poster ?? shot.src} alt={alt} accessible={!!alt} contentFit={whole ? 'contain' : 'cover'} contentPosition={whole ? 'center' : pos} draggable={false} style={StyleSheet.absoluteFill} />}
    </View>
  );
}

/** Какой высоты показать снимок шириной w: как снят, но без крайностей. */
export const tall = (shot: Shot, w: number, min = 0.66, max = 1.25) => Math.round(w * clamp(shot.h / shot.w, min, max));

export function Avatar({ who, size = 40 }: { who: string; size?: number }) {
  const b = usePaint();
  const { me } = useStore();
  const shot = who === 'me' ? me.face : personOf(who).face;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: b.high, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      {shot ? <Image source={shot.src} contentFit="cover" style={StyleSheet.absoluteFill} /> : <Icon name="user" size={size * 0.5} color={b.quiet} />}
    </View>
  );
}

/** Снимки листаются внутри карточки. Высота одна на всю галерею, по первому снимку. */
export function Gallery({ shots, w, h, radius = r.m, onOpen, name }: { shots: Shot[]; w: number; h: number; radius?: number; onOpen: (k: number) => void; name: string }) {
  const b = usePaint();
  const [at, setAt] = useState(0);
  const ref = useRef<ScrollView>(null);
  const { width } = useWindowDimensions();
  // Мышью листать неудобно: на компьютере даём стрелки.
  const desk = Platform.OS === 'web' && width > 520;
  const go = (k: number) => { setAt(k); ref.current?.scrollTo({ x: k * w, animated: true }); };
  const arrow = (k: number, side: 'left' | 'right') => (
    <View style={{ position: 'absolute', [side]: 8, top: h / 2 - 22 }}>
      <Tap label={side === 'left' ? 'Предыдущий снимок' : 'Следующий снимок'} onPress={() => go(k)} style={{ width: 44, height: 44, borderRadius: r.m, backgroundColor: b.bg, alignItems: 'center', justifyContent: 'center' }}><Icon name={side === 'left' ? 'back' : 'chevron'} size={22} /></Tap>
    </View>
  );
  return (
    <View style={{ width: w, height: h, borderRadius: radius, overflow: 'hidden', backgroundColor: shots[0].bg }}>
      <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEnabled={shots.length > 1} scrollEventThrottle={32} onScroll={(e) => setAt(clamp(Math.round(e.nativeEvent.contentOffset.x / w), 0, shots.length - 1))}>
        {shots.map((s, k) => (
          <Tap key={k} label={`${name}, снимок ${k + 1} из ${shots.length}`} onPress={() => onOpen(k)}><Pic shot={s} radius={0} still={k !== at} style={{ width: w, height: h }} /></Tap>
        ))}
      </ScrollView>
      {shots.length > 1 && <View pointerEvents="none" style={{ position: 'absolute', right: 10, bottom: 10, paddingHorizontal: 8, height: 26, borderRadius: r.s, backgroundColor: b.bg, justifyContent: 'center' }}><T kind="tag" style={{ fontVariant: ['tabular-nums'] }}>{at + 1} / {shots.length}</T></View>}
      {desk && at > 0 && arrow(at - 1, 'left')}
      {desk && at < shots.length - 1 && arrow(at + 1, 'right')}
    </View>
  );
}

/** Снимки на весь экран: щипок, двойной тап и кнопки плюс и минус. Вещь видно целиком. */
export function Viewer() {
  const { view, unlook } = useB();
  return view ? <Stage key={`${view.at}`} shots={view.shots} from={view.at} onClose={unlook} /> : null;
}

const MAX = 4;
function Stage({ shots, from, onClose }: { shots: Shot[]; from: number; onClose: () => void }) {
  const b = usePaint();
  const { w, h, top, bottom } = useFrame();
  const [at, setAt] = useState(from);
  const [big, setBig] = useState(false);
  const s = useSharedValue(1);
  const s0 = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const x0 = useSharedValue(0);
  const y0 = useSharedValue(0);
  const reset = () => { s.value = withTiming(1); x.value = withTiming(0); y.value = withTiming(0); setBig(false); };
  const to = (k: number) => { if (k < 0 || k >= shots.length) return; s.value = 1; x.value = 0; y.value = 0; setBig(false); setAt(k); };
  const zoom = (k: number) => { const v = clamp(k, 1, MAX); if (v === 1) return reset(); s.value = withTiming(v); setBig(true); };
  const swipe = (dx: number, dy: number) => { if (Math.abs(dy) > 120 && Math.abs(dy) > Math.abs(dx)) onClose(); else if (Math.abs(dx) > 50) to(at + (dx < 0 ? 1 : -1)); };

  const pinch = Gesture.Pinch().onBegin(() => { s0.value = s.value; }).onUpdate((e) => { s.value = Math.min(MAX, Math.max(1, s0.value * e.scale)); }).onEnd(() => { scheduleOnRN(setBig, s.value > 1.02); if (s.value <= 1.02) { s.value = withTiming(1); x.value = withTiming(0); y.value = withTiming(0); } });
  const pan = Gesture.Pan().minDistance(8).onBegin(() => { x0.value = x.value; y0.value = y.value; }).onUpdate((e) => {
    if (s.value <= 1.02) return;
    const mx = (w * (s.value - 1)) / 2;
    const my = (h * (s.value - 1)) / 2;
    x.value = Math.min(mx, Math.max(-mx, x0.value + e.translationX));
    y.value = Math.min(my, Math.max(-my, y0.value + e.translationY));
  }).onEnd((e) => { if (s.value <= 1.02) scheduleOnRN(swipe, e.translationX, e.translationY); });
  const twice = Gesture.Tap().numberOfTaps(2).onEnd(() => { scheduleOnRN(zoom, s.value > 1.02 ? 1 : 2.5); });
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }, { scale: s.value }] }));
  const shot = shots[at];
  return (
    <Animated.View entering={FadeIn.duration(160)} role="dialog" aria-label="Снимок" style={[StyleSheet.absoluteFill, { backgroundColor: b.stage, zIndex: 60 }]}>
      <GestureDetector gesture={Gesture.Simultaneous(pinch, Gesture.Race(twice, pan))}>
        <Animated.View style={[StyleSheet.absoluteFill, style]}><Pic shot={shot} whole radius={0} style={{ width: w, height: h, backgroundColor: 'transparent' }} /></Animated.View>
      </GestureDetector>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, paddingTop: top, backgroundColor: b.bg, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, height: top + 50 }}>
        <Ico name="close" label="Закрыть" onPress={onClose} />
        <View style={{ flex: 1, alignItems: 'center', paddingRight: 44 }}><T kind="strong">{at + 1} из {shots.length}</T></View>
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: bottom, backgroundColor: b.bg, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6 }}>
        <View style={{ flexDirection: 'row' }}>
          <Ico name="back" label="Предыдущий" color={at ? b.ink : b.line} onPress={() => to(at - 1)} />
          <Ico name="chevron" label="Следующий" color={at < shots.length - 1 ? b.ink : b.line} onPress={() => to(at + 1)} />
        </View>
        <View style={{ flexDirection: 'row' }}>
          <Ico name="minus" label="Уменьшить" color={big ? b.ink : b.line} onPress={() => zoom(s.value - 1)} />
          <Ico name="add" label="Увеличить" onPress={() => zoom(s.value + 1)} />
        </View>
      </View>
    </Animated.View>
  );
}
