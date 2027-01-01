import { View } from 'react-native';

import { personOf, useStore } from '@/data/store';
import type { Comment } from '@/data/things';
import { font, lookSkin, type Skin } from '@/theme';
import { useLook } from '@/theme/look';

import { Face } from './Photo';
import { T } from './ui';

export function CommentRow({ c: m, owner, skin: asked }: { c: Comment; owner: string; skin?: Skin }) {
  const store = useStore();
  const look = useLook();
  const skin = asked ?? lookSkin(look);
  const p = personOf(m.by);
  const face = m.by === 'me' ? store.me.face : p.face;
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      {face && <Face shot={face} size={36} />}
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <T color={skin.ink} style={{ fontFamily: font.medium }}>{m.by === 'me' ? store.me.name || 'Ты' : p.name}</T>
          <T kind="note" color={skin.quiet}>{m.by === owner && m.by !== 'me' ? `хозяин, ${m.ago}` : m.ago}</T>
        </View>
        <T color={skin.soft} style={{ fontSize: 16, lineHeight: 22 }}>{m.text}</T>
      </View>
    </View>
  );
}
