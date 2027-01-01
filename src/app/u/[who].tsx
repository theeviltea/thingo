import { Redirect, useLocalSearchParams } from 'expo-router';

import { people } from '@/data/things';
import { Wall } from '@/features/Wall';

export default function Person() {
  const { who } = useLocalSearchParams<{ who: string }>();
  if (!people[who]) return <Redirect href="/feed" />;
  return <Wall kind="person" key={who} who={who} />;
}
