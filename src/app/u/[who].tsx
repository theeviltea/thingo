import { Redirect, useLocalSearchParams } from 'expo-router';

import { people } from '@/data/things';
import { Swap } from '@/features/Swap';

export default function Person() {
  const { who } = useLocalSearchParams<{ who: string }>();
  if (!people[who]) return <Redirect href="/feed" />;
  return <Swap key={who} who={who} />;
}
