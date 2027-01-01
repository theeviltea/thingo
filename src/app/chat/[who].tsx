import { Redirect, useLocalSearchParams } from 'expo-router';

import { useStore } from '@/data/store';
import { people } from '@/data/things';
import { Chat } from '@/features/Chats';

/** Переписка с человеком. `thing`: вещь, с которой начали разговор. */
export default function ChatWith() {
  const { who, thing } = useLocalSearchParams<{ who: string; thing?: string }>();
  const { telegram } = useStore();
  if (!people[who] || !telegram) return <Redirect href="/chats" />;
  return <Chat key={who} who={who} about={thing} />;
}
