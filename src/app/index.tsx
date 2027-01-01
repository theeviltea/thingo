import { Redirect } from 'expo-router';

import { useStore } from '@/data/store';

export default function Index() {
  const { seen } = useStore();
  return <Redirect href={seen ? '/feed' : '/start'} />;
}
