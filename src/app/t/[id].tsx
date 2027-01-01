import { useLocalSearchParams } from 'expo-router';

import { Swap } from '@/features/Swap';

/** Сюда ведёт ссылка из сторис или чата. Регистрация не нужна. */
export default function ThingLink() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Swap key={id} openId={id} />;
}
