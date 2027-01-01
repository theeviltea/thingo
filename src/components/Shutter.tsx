import { useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';

import { cover, sample, type Shot } from '@/data/things';
import { fromCamera, manyFromGallery } from '@/lib';
import { c } from '@/theme';

import { useFrame } from './Frame';
import { Glass } from './Glass';
import { Icon, Tap } from './ui';

export type Snap = { shots: Shot[]; sample?: boolean };

/** Галерея, спуск и вещь-пример для тех, кто просто пробует. */
export function Shutter({ onSnap, demo = true }: { onSnap: (s: Snap) => void; demo?: boolean }) {
  const { bottom } = useFrame();
  const [busy, setBusy] = useState(false);
  const take = async (from: () => Promise<Shot[]>) => {
    if (busy) return;
    setBusy(true);
    try {
      const shots = await from();
      if (shots.length) onSnap({ shots });
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: bottom + 20, zIndex: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 34 }}>
      <Tap label="Взять из галереи" onPress={() => take(() => manyFromGallery())}>
        <Glass tone="mid" radius={28} style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="image" />
        </Glass>
      </Tap>
      <Tap label="Снять" onPress={() => take(async () => { const s = await fromCamera(); return s ? [s] : []; })} style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: c.paper, padding: 4, backgroundColor: 'rgba(0,0,0,.35)' }}>
        <View style={{ flex: 1, borderRadius: 32, backgroundColor: c.lime }} />
      </Tap>
      {!demo ? <View style={{ width: 56 }} /> : <Tap label="Взять камеру для примера" onPress={() => onSnap({ shots: sample.stories[0].shots, sample: true })} style={{ width: 56, height: 56, borderRadius: 28, overflow: 'hidden', borderWidth: 2, borderColor: 'rgba(255,255,255,.6)', backgroundColor: '#060606' }}>
        <Image source={cover(sample).src} contentFit="cover" contentPosition={{ left: '88%', top: '50%' }} style={{ flex: 1 }} />
      </Tap>}
    </View>
  );
}
