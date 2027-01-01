import { useLocalSearchParams } from 'expo-router';

import { EditThing } from '@/features/Edit';

export default function Edit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditThing key={id} id={id} />;
}
