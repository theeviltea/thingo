import { useState } from 'react';
import { View } from 'react-native';

import { cover, type Shot, type Thing } from '@/data/things';
import { fromCamera, manyFromGallery } from '@/lib';
import { c } from '@/theme';
import { useLook } from '@/theme/look';

import { useFrame } from './Frame';
import { Glass } from './Glass';
import { Face } from './Photo';
import { Icon, Tap } from './ui';

export type Snap = { shots: Shot[]; sample?: boolean };

/** Галерея, спуск и вещь-пример для тех, кто просто пробует. */
export function Shutter({ onSnap, demo }: { onSnap: (s: Snap) => void; demo?: Thing }) {
  const { bottom } = useFrame();
  const look = useLook();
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
        <Glass tone={look.tone} radius={28} style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="image" />
        </Glass>
      </Tap>
      <Tap label="Снять" onPress={() => take(async () => { const s = await fromCamera(); return s ? [s] : []; })} style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: look.ink, padding: 4, backgroundColor: look.light ? 'transparent' : 'rgba(0,0,0,.35)' }}>
        <View style={{ flex: 1, borderRadius: 32, backgroundColor: c.lime }} />
      </Tap>
      {!demo ? <View style={{ width: 56 }} /> : <Tap label={`Взять для примера: ${demo.name}`} onPress={() => onSnap({ shots: demo.stories[0].shots, sample: true })} style={{ width: 56, height: 56, borderRadius: 28, overflow: 'hidden', borderWidth: 2, borderColor: look.light ? look.ink : 'rgba(255,255,255,.6)', backgroundColor: look.light ? look.well : '#060606' }}>
        <Face shot={cover(demo)} size={52} />
      </Tap>}
    </View>
  );
}
