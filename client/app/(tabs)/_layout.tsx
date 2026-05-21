import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome6 } from '@expo/vector-icons';
import { useCSSVariable } from 'uniwind';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const [background, muted, accent, border] = useCSSVariable([
    '--color-background',
    '--color-muted',
    '--color-accent',
    '--color-border',
  ]) as string[];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: background,
          borderTopWidth: 1,
          borderTopColor: border,
          height: Platform.OS === 'web' ? 55 : 50 + insets.bottom,
          paddingTop: 8,
          paddingBottom: Platform.OS === 'web' ? 8 : insets.bottom,
        },
        tabBarActiveTintColor: accent,
        tabBarInactiveTintColor: muted,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: '个人',
          tabBarIcon: ({ color }) => (
            <FontAwesome6 name="user" size={20} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="industry"
        options={{
          title: '行业',
          tabBarIcon: ({ color }) => (
            <FontAwesome6 name="building" size={20} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="public-sentiment"
        options={{
          title: '舆情',
          tabBarIcon: ({ color }) => (
            <FontAwesome6 name="fire" size={20} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
