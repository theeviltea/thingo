import { useLocalSearchParams } from 'expo-router';

import { Shelf } from '@/features/Shelf';

export default function TheirShelf() {
  const { who } = useLocalSearchParams<{ who: string }>();
  return <Shelf who={who} />;
}
