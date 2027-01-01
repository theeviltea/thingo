import { useState, type ReactNode } from 'react';
import { Platform, TextInput, View, type TextStyle } from 'react-native';

import { useFrame } from '@/components/Frame';

import { kinds, r, usePaint } from './theme';
import { Icon, Tap } from './ui';

const bare: TextStyle = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : {};

/** Поле ввода внизу экрана: растёт до четырёх строк, отправка лаймовая, когда есть что отправить. */
export function Composer({ value, onChange, onSend, hint, left, auto }: { value: string; onChange: (v: string) => void; onSend: () => void; hint: string; left?: ReactNode; auto?: boolean }) {
  const b = usePaint();
  const { bottom } = useFrame();
  const [h, setH] = useState(48);
  const ready = !!value.trim();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 10, paddingBottom: bottom, borderTopWidth: 1, borderColor: b.line, backgroundColor: b.bg }}>
      {left}
      <TextInput aria-label={hint} placeholder={hint} placeholderTextColor={b.quiet} value={value} autoFocus={auto} multiline onChangeText={(v) => { onChange(v); if (!v) setH(48); }} onContentSizeChange={(e) => setH(Math.min(116, Math.max(48, e.nativeEvent.contentSize.height)))}
        onKeyPress={(e) => { const k = e.nativeEvent as unknown as { key: string; shiftKey?: boolean }; if (Platform.OS === 'web' && k.key === 'Enter' && !k.shiftKey) { e.preventDefault(); onSend(); } }}
        style={[kinds.body, bare, { flex: 1, minWidth: 0, height: h, color: b.ink, backgroundColor: b.up, borderWidth: 1, borderColor: b.line, borderRadius: r.m, paddingHorizontal: 14, paddingVertical: 11 }]} />
      <Tap label="Отправить" aria-disabled={!ready} onPress={onSend} style={{ width: 48, height: 48, borderRadius: r.m, backgroundColor: ready ? b.lime : b.high, alignItems: 'center', justifyContent: 'center' }}><Icon name="send" size={22} color={ready ? b.dark : b.quiet} /></Tap>
    </View>
  );
}
