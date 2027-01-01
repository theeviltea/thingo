import { useLocalSearchParams } from 'expo-router';

import { SettingsPage, type Page } from '@/features/Settings';

export default function Inside() {
  const { page } = useLocalSearchParams<{ page: Page }>();
  return <SettingsPage key={page} page={page} />;
}
