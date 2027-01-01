import { View } from 'react-native';

import { personOf, useStore } from '@/data/store';
import type { Comment } from '@/data/things';
import { c, font, skinOf, type Skin } from '@/theme';

import { Face } from './Photo';
import { T } from './ui';

const darkSkin = skinOf('dark', c.back);

export function CommentRow({ c: m, owner, skin = darkSkin }: { c: Comment; owner: string; skin?: Skin }) {
  const store = useStore();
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
