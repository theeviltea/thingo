import { Redirect, useLocalSearchParams } from 'expo-router';

import { useStore } from '@/data/store';
import { Wall } from '@/features/Wall';

/** Вещь по ссылке из сторис или чата. Регистрация не нужна. */
export default function ThingLink() {
  const { id, s, swap } = useLocalSearchParams<{ id: string; s?: string; swap?: string }>();
  const { things } = useStore();
  const t = things.find((x) => x.id === id);
  if (!t) return <Redirect href="/feed" />;
  return <Wall kind="home" key={id} openId={id} from={s} swap={swap === '1' && !!t.open && t.owner !== 'me'} />;
}
