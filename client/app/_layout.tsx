import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LogBox } from 'react-native';
import Toast from 'react-native-toast-message';
import { Provider } from '@/components/Provider';
import '../global.css';

LogBox.ignoreLogs([
  "TurboModuleRegistry.getEnforcing(...): 'RNMapsAirModule' could not be found",
]);

export default function RootLayout() {
  return (
    <Provider>
      <Stack
        screenOptions={{
          animation: 'slide_from_right',
          gestureEnabled: true,
          gestureDirection: 'horizontal',
          headerShown: false
        }}
      >
        <Stack.Screen name="index" options={{ title: "" }} />
        <Stack.Screen name="onboarding" options={{ title: "欢迎使用", animation: 'slide_from_bottom' }} />
        <Stack.Screen name="(tabs)" options={{ title: "" }} />
        <Stack.Screen name="feed-detail" options={{ title: "文章详情" }} />
        <Stack.Screen name="import-sources" options={{ title: "导入信源" }} />
        <Stack.Screen name="structured-settings" options={{ title: "输出结构设置" }} />
        <Stack.Screen name="structured-preview" options={{ title: "结构化预览" }} />
      </Stack>
      <Toast />
    </Provider>
  );
}
