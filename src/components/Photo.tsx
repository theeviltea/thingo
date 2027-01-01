import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import type { Shot, Thing } from '@/data/things';
import { place } from '@/lib';
import { ease, SLOW } from '@/theme';

export type Mode = 'full' | 'half' | 'tile' | 'strip';

type Props = {
  shot: Shot;
  w: number;
  h: number;
  mode: Mode;
  mid?: number;
  cover?: number;
  /** Плавно переезжать между кадрами. */
  glide?: boolean;
  hidden?: boolean;
  alt?: string;
};

/** Фото или видео вещи, кадрированное под прямоугольник w×h. Родитель обрезает края. */
export function Photo({ shot, w, h, mode, mid, cover, glide, hidden, alt }: Props) {
  const still = useReducedMotion();
  const box = place(shot, shot[mode] ?? (mode === 'tile' || mode === 'strip' ? shot.half : undefined) ?? shot.full, w, h, mid, cover);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', opacity: hidden ? 0 : 1 },
        box,
        { transitionProperty: glide ? ['left', 'top', 'width', 'height', 'opacity'] : ['opacity'], transitionDuration: still ? 0 : SLOW, transitionTimingFunction: ease },
      ]}>
      {shot.video ? <Clip shot={shot} play={!hidden} /> : <Image source={shot.src} alt={alt} accessible={!!alt} contentFit="fill" draggable={false} style={StyleSheet.absoluteFill} />}
    </Animated.View>
  );
}

function Clip({ shot, play }: { shot: Shot; play: boolean }) {
  const player = useVideoPlayer(typeof shot.src === 'number' ? shot.src : (shot.src.uri ?? null), (p) => {
    p.loop = true;
    p.muted = true;
  });
  useEffect(() => {
    if (play) player.play();
    else player.pause();
  }, [play, player]);
  return <VideoView player={player} nativeControls={false} contentFit="cover" style={StyleSheet.absoluteFill} />;
}

/** Все снимки вещи стопкой, виден один. */
export function ThingCard({ thing, at = 0, w, h, mode, glide }: { thing: Thing; at?: number; w: number; h: number; mode: Mode; glide?: boolean }) {
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: thing.shots[at]?.bg, overflow: 'hidden' }]}>
      {thing.shots.map((s, k) => (
        <Photo key={k} shot={s} w={w} h={h} mode={mode} glide={glide} hidden={k !== at} alt={k === at ? thing.name : undefined} />
      ))}
    </View>
  );
}

/** Размытое фото вместо пустого фона: стеклу есть что преломлять. */
export function Haze({ shot }: { shot: Shot }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: '#22231f' }]}>
      {!shot.video && <Image source={shot.src} blurRadius={50} contentFit="cover" style={{ position: 'absolute', left: -60, right: -60, top: -60, bottom: -60 }} />}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(16,16,14,.5)' }]} />
    </View>
  );
}

/** Круглое фото: аватар, подборка, категория. */
export function Face({ shot, size, alt }: { shot: Shot; size: number; alt?: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: shot.bg, flexShrink: 0 }}>
      <Photo shot={shot} w={size} h={size} mode="tile" alt={alt} />
    </View>
  );
}
