import { Redirect, useLocalSearchParams } from 'expo-router';

import { Crowd } from '@/features/Crowd';

/** `who`: чьи подписчики и подписки. `id`: кому понравилась вещь. */
export default function People() {
  const { kind, who, id } = useLocalSearchParams<{ kind: string; who?: string; id?: string }>();
  if (kind !== 'fans' && kind !== 'follows' && kind !== 'likes') return <Redirect href="/feed" />;
  return <Crowd key={`${kind}-${who}-${id}`} kind={kind} who={who} id={id} />;
}
