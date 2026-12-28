import { Tabs } from 'expo-router';

import BottomNav from '@/components/BottomNav';

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <BottomNav {...props} />}
      screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="playlist" options={{ title: 'Playlist' }} />
      <Tabs.Screen name="favorite" options={{ title: 'Favorite' }} />
      <Tabs.Screen name="more" options={{ title: 'More' }} />
    </Tabs>
  );
}
