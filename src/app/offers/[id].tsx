import { useState } from 'react';
import { View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useFrame } from '@/components/Frame';
import { Photo, ThingCard } from '@/components/Photo';
import { Dock, DockText, Eyes, Icon, Lime, Pill, Round, Seam, Soft } from '@/components/ui';
import { ownerOf, useStore } from '@/data/store';
import { cover, told } from '@/data/things';
import { buzz, tales } from '@/lib';
import { ease, inkOn, overPhoto, SLOW } from '@/theme';
import { useLook } from '@/theme/look';

/** Хозяин листает предложения: влево мимо, вправо давай. */
export default function Offers() {
  const look = useLook();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { w, h, top } = useFrame();
  const store = useStore();
  const still = useReducedMotion();
  const ms = still ? 0 : SLOW;
  const [deal, setDeal] = useState(false);
  const x = useSharedValue(0);

  const mine = store.mine.find((t) => t.id === id);
  const offers = mine ? store.offersFor(mine.id) : [];
  const [taken, setTaken] = useState('');
  // Согласился: держим ту же пару на экране, хотя из ожидающих она уже ушла.
  const now = store.deals.find((d) => d.id === taken) ?? offers[0];
  const cur = now && store.things.find((t) => t.id === now.theirs);

  const take = () => {
    buzz(true);
    x.set(withTiming(0, { duration: 200 }));
    if (!now) return;
    setTaken(now.id);
    store.answer(now.id, true);
    setDeal(true);
  };
  const skip = () => {
    if (!mine || !cur) return;
    store.answer(now.id, false);
    x.set(0);
    if (offers.length === 1) router.replace('/me');
  };
  const fly = () => {
    x.set(withTiming(-w * 1.1, { duration: still ? 0 : 260, easing: Easing.in(Easing.quad) }, (ok) => { if (ok) scheduleOnRN(skip); }));
  };

  const pan = Gesture.Pan()
    .enabled(!deal)
    .activeOffsetX([-12, 12])
    .onUpdate((e) => { x.set(e.translationX); })
    .onEnd((e) => {
      const push = e.translationX + e.velocityX * 0.15;
      if (push < -w * 0.32) x.set(withTiming(-w * 1.1, { duration: 200 }, (ok) => { if (ok) scheduleOnRN(skip); }));
      else if (push > w * 0.32) scheduleOnRN(take);
      else x.set(withTiming(0, { duration: 260 }));
    });
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { rotate: `${x.get() / 60}deg` }] }));

  if (!mine || !cur) return <Redirect href="/me" />;

  const half = Math.round(h / 2);
  const after = offers.find((d) => d.id !== now.id);
  const next = after && store.things.find((t) => t.id === after.theirs);
  const tone = deal || look.light ? look.tone : cur.tone;
  const over = overPhoto(look, cur.tone);
  const who = ownerOf(cur);
  const sh = deal ? half : h;
  const box = deal ? { left: 0, top: half, width: w, height: h - half, borderRadius: 0 } : { left: 12, top, width: 88, height: 116, borderRadius: 26 };

  return (
    <View style={{ width: w, height: h, backgroundColor: look.back, overflow: 'hidden' }}>
      {next && !deal && <View style={{ position: 'absolute', width: w, height: h }}><ThingCard thing={next} w={w} h={h} mode="full" /></View>}
      <GestureDetector gesture={pan} touchAction="pan-y">
        <Animated.View key={cur.id} style={[{ position: 'absolute', left: 0, top: 0, width: w, height: h }, slide]}>
          <Animated.View style={{ width: w, height: sh, overflow: 'hidden', transitionProperty: 'height', transitionDuration: ms, transitionTimingFunction: ease }}>
            <ThingCard thing={cur} w={w} h={sh} mode={deal ? 'half' : 'full'} glide />
          </Animated.View>
        </Animated.View>
      </GestureDetector>
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', overflow: 'hidden', backgroundColor: cover(mine).bg, zIndex: deal ? 1 : 3, transitionProperty: ['left', 'top', 'width', 'height', 'borderRadius'], transitionDuration: ms, transitionTimingFunction: ease }, !deal && { boxShadow: '0px 0px 0px 2px rgba(255,255,255,.55), 0px 14px 34px rgba(0,0,0,.35)' }, box]}>
        <Photo shot={cover(mine)} w={box.width} h={box.height} mode="half" mid={deal ? (box.height - 90) / 2 : undefined} glide alt={`Твоя вещь: ${mine.name}`} />
      </Animated.View>

      {deal ? (
        <>
          <Round tone={over} label="К вещи" onPress={() => (router.canGoBack() ? router.back() : router.replace('/me'))}><Icon name="back" color={inkOn(over)} /></Round>
          <Seam y={half} size={104}><Eyes light={false} wow width={62} /></Seam>
          <Dock>
            <DockText title="По рукам!" note={'Договоритесь, где встретиться'} />
            <Lime text="В чат" onPress={() => router.replace({ pathname: '/chat/[who]', params: { who: now.who } })} />
          </Dock>
        </>
      ) : (
        <>
          {offers.length > 1 && <Pill tone={tone} text={`Ещё ${offers.length - 1}`} />}
          <Dock tone={tone}>
            <DockText tone={tone} title={cur.name} note={`${who.name}, ${tales(told(cur))}`} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Soft tone={tone} icon="close" label="Мимо" onPress={fly} />
              <Lime text="Давай" onPress={take} />
            </View>
          </Dock>
        </>
      )}

    </View>
  );
}
