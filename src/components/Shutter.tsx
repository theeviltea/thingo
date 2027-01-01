import { useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';

import { sample, type Shot } from '@/data/things';
import { fromCamera, fromGallery } from '@/lib';
import { c } from '@/theme';

import { useFrame } from './Frame';
import { Glass } from './Glass';
import { Icon, Tap } from './ui';

export type Snap = { shots: Shot[]; sample?: boolean };

/** Галерея, спуск и вещь-пример для тех, кто просто пробует. */
export function Shutter({ onSnap }: { onSnap: (s: Snap) => void }) {
  const { bottom } = useFrame();
  const [busy, setBusy] = useState(false);
  const take = async (from: () => Promise<Shot | null>) => {
    if (busy) return;
    setBusy(true);
    try {
      const shot = await from();
      if (shot) onSnap({ shots: [shot] });
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: bottom + 20, zIndex: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 34 }}>
      <Tap label="Взять из галереи" onPress={() => take(fromGallery)}>
        <Glass tone="mid" radius={28} style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="image" />
        </Glass>
      </Tap>
      <Tap label="Снять" onPress={() => take(fromCamera)} style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: c.paper, padding: 4, backgroundColor: 'rgba(0,0,0,.35)' }}>
        <View style={{ flex: 1, borderRadius: 32, backgroundColor: c.lime }} />
      </Tap>
      <Tap label="Взять камеру для примера" onPress={() => onSnap({ shots: sample.shots, sample: true })} style={{ width: 56, height: 56, borderRadius: 28, overflow: 'hidden', borderWidth: 2, borderColor: 'rgba(255,255,255,.6)', backgroundColor: '#060606' }}>
        <Image source={sample.shots[0].src} contentFit="cover" contentPosition={{ left: '88%', top: '50%' }} style={{ flex: 1 }} />
      </Tap>
    </View>
  );
}
