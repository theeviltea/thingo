import { useLocalSearchParams } from 'expo-router';

import { cats, type Cat } from '@/data/things';
import { Wall } from '@/features/Wall';

export default function Explore() {
  const { cat } = useLocalSearchParams<{ cat?: string }>();
  const at = cat && cat in cats ? (cat as Cat) : undefined;
  return <Wall key={at ?? 'all'} kind="explore" cat={at} />;
}
