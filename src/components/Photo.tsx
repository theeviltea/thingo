import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { cover as coverOf, type Shot, type Thing } from '@/data/things';
import { useStore } from '@/data/store';
import { place } from '@/lib';
import { ease, SLOW } from '@/theme';
import { useLook } from '@/theme/look';

export type Mode = 'full' | 'half' | 'tile';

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
  /** Смотрят именно на эту вещь: видео идёт, даже если в ленте оно выключено. */
  watch?: boolean;
  alt?: string;
};

/** Фото или видео вещи, кадрированное под прямоугольник w×h. Родитель обрезает края. */
export function Photo({ shot, w, h, mode, mid, cover, glide, hidden, watch, alt }: Props) {
  const still = useReducedMotion();
  const box = place(shot, shot[mode] ?? (mode === 'tile' ? shot.half : undefined) ?? shot.full, w, h, mid, cover);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', opacity: hidden ? 0 : 1 },
        box,
        { transitionProperty: glide ? ['left', 'top', 'width', 'height', 'opacity'] : ['opacity'], transitionDuration: still ? 0 : SLOW, transitionTimingFunction: ease },
      ]}>
      {shot.video ? <Clip shot={shot} play={!hidden} watch={watch} /> : <Image source={shot.src} alt={alt} accessible={!!alt} contentFit="fill" draggable={false} style={StyleSheet.absoluteFill} />}
    </Animated.View>
  );
}

/** require('x.mp4') на телефоне даёт число, на вебе строку с адресом, а галерея даёт { uri }. */
const videoSource = ({ src }: Shot) => (typeof src === 'object' ? (src.uri ?? null) : (src as number | string));

function Clip({ shot, play: ask, watch }: { shot: Shot; play: boolean; watch?: boolean }) {
  const { video } = useStore().prefs;
  const play = ask && (video || !!watch);
  const player = useVideoPlayer(videoSource(shot), (p) => {
    p.loop = true;
    p.muted = true;
  });
  useEffect(() => {
    if (play) player.play();
    else player.pause();
  }, [play, player]);
  return (
    <>
      {shot.poster && <Image source={shot.poster} contentFit="cover" style={StyleSheet.absoluteFill} />}
      {/* Размер явно: на вебе тег video сам по краям не растягивается. */}
      {(play || !shot.poster) && <VideoView player={player} nativeControls={false} playsInline contentFit="cover" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} />}
    </>
  );
}

/** Снимок целиком закрывает прямоугольник, без ручного кадра. Для плёнки внутри истории. */
export function Cover({ shot, w, h, radius = 0, alt }: { shot: Shot; w: number; h: number; radius?: number; alt?: string }) {
  return (
    <View style={{ width: w, height: h, borderRadius: radius, overflow: 'hidden', backgroundColor: shot.bg }}>
      {shot.video ? <Clip shot={shot} play /> : <Image source={shot.src} alt={alt} accessible={!!alt} contentFit="cover" draggable={false} style={StyleSheet.absoluteFill} />}
    </View>
  );
}

/** Обложка вещи: первый снимок свежей истории. */
export function ThingCard({ thing, w, h, mode, glide }: { thing: Thing; w: number; h: number; mode: Mode; glide?: boolean }) {
  const shot = coverOf(thing);
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: shot.bg, overflow: 'hidden' }]}>
      <Photo shot={shot} w={w} h={h} mode={mode} glide={glide} alt={thing.name} />
    </View>
  );
}

/** Размытое фото вместо пустого фона: стеклу есть что преломлять. */
export function Haze({ shot }: { shot: Shot }) {
  const look = useLook();
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: look.well }]}>
      {(!shot.video || !!shot.poster) && <Image source={shot.poster ?? shot.src} blurRadius={50} contentFit="cover" style={{ position: 'absolute', left: -60, right: -60, top: -60, bottom: -60 }} />}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: look.veil }]} />
    </View>
  );
}

/** Стоп-кадр: для мелочей, где видео ни к чему. */
const frozen = (s: Shot): Shot => (s.video && s.poster ? { ...s, src: s.poster, video: false } : s);

/** Круглое фото: аватар, подборка, категория. */
export function Face({ shot, size, alt }: { shot: Shot; size: number; alt?: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: shot.bg, flexShrink: 0 }}>
      <Photo shot={frozen(shot)} w={size} h={size} mode="tile" alt={alt} />
    </View>
  );
}
